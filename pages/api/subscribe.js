import stripe from "../../lib/stripe";
import { DateTime } from "luxon";

export default async function handler(req, res) {
  console.log("🟢 2-Class Subscription API called:", req.method);
  console.log("🟢 Request body:", req.body);

  if (req.method !== "POST") {
    console.warn("⚠️ Method not allowed:", req.method);
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      name,
      email,
      phone,
      paymentMethodId,
      address,
      selectedTrack,
      firstMonthAmount,
      couponCode,
      vacationDays = [],
    } = req.body;

    const STRIPE_COUPON_ID = "DED3tRfX";
    const VALID_FRONTEND_CODE = "NEWSTUDENT";

    if (!email || !selectedTrack || !paymentMethodId) {
      console.error("❌ Missing required fields:", { email, selectedTrack, paymentMethodId });
      return res.status(400).json({ error: "Missing required fields" });
    }

    // --------------------------------------------------
    // CREATE CUSTOMER
    // --------------------------------------------------
    const customer = await stripe.customers.create({
      name,
      email,
      phone,
      address: {
        line1: address?.line1 || "",
        line2: address?.line2 || "",
        city: address?.city || "",
        state: address?.state || "",
        postal_code: address?.postal_code || "",
        country: address?.country || "",
      },
      payment_method: paymentMethodId,
      invoice_settings: { default_payment_method: paymentMethodId },
    });
    console.log("✅ Customer created:", customer.id);

    // --------------------------------------------------
    // Parse vacation days
    // --------------------------------------------------
    const vacationDateTimes = Array.isArray(vacationDays)
      ? vacationDays
          .map((d) => DateTime.fromISO(d, { zone: "America/Chicago" }))
          .filter((d) => d.isValid)
      : [];
    console.log("🟢 Vacation days received:", vacationDateTimes.map((d) => d.toISODate()));

    // --------------------------------------------------
    // Compute remaining classes
    // --------------------------------------------------
    const perClassPrice = 22.5;
    const maxClasses = 2;
    const nowCT = DateTime.now().setZone("America/Chicago");
    const currentMonth = nowCT.month;

    const getRemainingClasses = (weekday, cutoffHour, cutoffMinute) => {
      let count = 0;
      let d = nowCT.startOf("day");

      // If today is past cutoff, move to next day
      if (nowCT.hour > cutoffHour || (nowCT.hour === cutoffHour && nowCT.minute >= cutoffMinute)) {
        d = d.plus({ days: 1 });
      }

      // Move to first occurrence of desired weekday
      const daysUntilNext = (weekday + 7 - d.weekday) % 7;
      d = d.plus({ days: daysUntilNext });

      while (d.month === currentMonth && count < 10) {
        const isVacation = vacationDateTimes.some((v) => v.hasSame(d, "day"));
        if (!isVacation) {
          count++;
          console.log(`✅ Counting class on ${d.toISODate()} for ${selectedTrack}`);
        } else {
          console.log(`⚠️ Skipping vacation class on ${d.toISODate()} for ${selectedTrack}`);
        }
        d = d.plus({ days: 7 });
      }

      return count;
    };

    const weekdayNumber = selectedTrack === "Tuesday" ? 2 : 6; // Tue or Sat
    const cutoffHour = selectedTrack === "Tuesday" ? 20 : 12;
    const cutoffMinute = 0;

    const countedClasses = Math.min(getRemainingClasses(weekdayNumber, cutoffHour, cutoffMinute), maxClasses);
    console.log(`🟢 ${selectedTrack} final remaining classes counted (after vacation & cap): ${countedClasses}`);

    const computedFirstMonthAmount = countedClasses * perClassPrice;
    const finalFirstMonthAmount = firstMonthAmount ?? computedFirstMonthAmount ?? 0;
    console.log(`🟢 Computed first month amount (after vacation & cap): $${computedFirstMonthAmount}`);
    console.log(`🟢 Final first month amount to charge: $${finalFirstMonthAmount}`);

    const baseMembership = "2 Group Classes / Monthly Membership (Auto-Pay) / In-Studio";
    const classWord = countedClasses === 1 ? "Class" : "Classes";
    const membershipName =
      countedClasses > 0
        ? `${baseMembership} / First Month / ${countedClasses} Group ${classWord} Purchased`
        : `${baseMembership} / First Month / 0 Group Classes Purchased`;

// --------------------------------------------------
// Stripe billing setup
// --------------------------------------------------
const billingCycleAnchor = Math.floor(
  nowCT.plus({ months: 1 }).startOf("month").set({ hour: 6 }).toSeconds()
);
const couponToApply = couponCode === VALID_FRONTEND_CODE ? STRIPE_COUPON_ID : undefined;

let subscription = null;
let paymentIntent = null;

// Metadata for all future invoices (simplified membership name)
const futureMembershipMetadata = {
  membership_name: baseMembership,
  mode: "subscription",
  payment_type: "recurring",
};

// Metadata for first invoice (includes First Month / X Classes Purchased)
const firstInvoiceMetadata = {
  membership_name: membershipName,
  mode: "subscription",
  payment_type: finalFirstMonthAmount > 0 ? "firstmonth" : "zerofirstmonth",
  firstMonthAmount: finalFirstMonthAmount,
  firstMonthClasses: countedClasses,
};

// -----------------------------
// CASE: Zero first month amount (trial)
// -----------------------------
if (finalFirstMonthAmount <= 0) {
  subscription = await stripe.subscriptions.create({
    customer: customer.id,
    items: [{ price: process.env.STRIPE_PRICE_ID }],
    trial_end: billingCycleAnchor,
    collection_method: "charge_automatically",
    coupon: couponToApply,
    metadata: { ...futureMembershipMetadata, subscription_id: null },
  });

  await stripe.subscriptions.update(subscription.id, {
    metadata: { ...futureMembershipMetadata, subscription_id: subscription.id },
  });
  console.log("✅ $0 first month subscription created:", subscription.id);

} else {
  // -----------------------------
  // CASE: Charge first month
  // -----------------------------
  paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(finalFirstMonthAmount * 100),
    currency: "usd",
    customer: customer.id,
    payment_method: paymentMethodId,
    off_session: true,
    confirm: true,
    description: membershipName,
    metadata: firstInvoiceMetadata, // First invoice metadata
  });
  console.log("✅ PaymentIntent created:", paymentIntent.id);

  subscription = await stripe.subscriptions.create({
    customer: customer.id,
    items: [{ price: process.env.STRIPE_PRICE_ID }],
    billing_cycle_anchor: billingCycleAnchor,
    proration_behavior: "none",
    collection_method: "charge_automatically",
    coupon: couponToApply,
    metadata: futureMembershipMetadata, // Metadata for recurring invoices
  });

  await stripe.paymentIntents.update(paymentIntent.id, {
    metadata: { ...paymentIntent.metadata, subscription_id: subscription.id },
  });
  await stripe.subscriptions.update(subscription.id, {
    metadata: { ...subscription.metadata, subscription_id: subscription.id },
  });
  console.log("✅ Paid subscription created:", subscription.id);
}

console.log(`✅ Subscription complete: ${subscription.id}, first month: $${finalFirstMonthAmount}`);

    return res.status(200).json({
      success: true,
      subscriptionId: subscription.id,
      subscriptionStatus: subscription.status,
      paymentIntentId: paymentIntent?.id || null,
      firstMonthAmount: finalFirstMonthAmount.toFixed(2),
      firstMonthClasses: countedClasses,
      membershipName,
    });
  } catch (err) {
    console.error("🔥 2-Class Subscription handler failed:", err);
    return res.status(500).json({ error: err.message });
  }
}
