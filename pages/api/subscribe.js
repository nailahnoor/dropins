import stripe from "../../lib/stripe";

// helper to convert any string to Title Case
function toTitleCase(str) {
  if (!str) return "";
  return str
    .toLowerCase()
    .split(" ")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * ✅ CENTRAL PRICING LOGIC (backend is source of truth)
 */
function calculatePrice(format, lessons, students) {
  const isOnline = format === "Online";

  // base pricing (you can adjust later easily here)
  const basePerLesson = isOnline ? 55 : 65;

  // student multiplier (example logic — adjust if needed)
  const studentMultiplier = students === 1 ? 1 : students === 2 ? 1.5 : 2;

  return basePerLesson * lessons * studentMultiplier;
}

export default async function handler(req, res) {
  console.log("🟢 Checkout API called:", req.method);
  console.log("🟢 Request body:", req.body);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      name,
      email,
      phone,
      paymentMethodId,
      address,

      selectedFormat,     // "Online" | "In-Studio"
      selectedQuantity,   // lessons
      selectedStudents,   // students
    } = req.body;

    if (!email || !paymentMethodId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // ------------------------------
    // VALIDATE + NORMALIZE INPUTS
    // ------------------------------
    const format = selectedFormat;
    const lessons = Number(selectedQuantity || 0);
    const students = Number(selectedStudents || 0);

    if (!format || !lessons || !students) {
      return res.status(400).json({
        error: "Missing lesson selection data"
      });
    }

    // ------------------------------
    // PRICE CALCULATION (SERVER-SIDE)
    // ------------------------------
    const totalPrice = calculatePrice(format, lessons, students);

    console.log("💰 Calculated price:", totalPrice);

    // ------------------------------
    // LABEL FOR STRIPE
    // ------------------------------
    const bookingLabel =
      `${format} • ${lessons} Lesson(s) • ${students} Student(s)`;

    // ------------------------------
    // CREATE CUSTOMER
    // ------------------------------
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
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    console.log("✅ Customer created:", customer.id);

    // ------------------------------
    // CREATE PAYMENT INTENT
    // ------------------------------
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalPrice * 100),
      currency: "usd",
      customer: customer.id,
      payment_method: paymentMethodId,
      off_session: true,
      confirm: true,

      description: bookingLabel,

      metadata: {
        payment_type: "private_lessons",

        format,
        lessons: String(lessons),
        students: String(students),

        calculated_price: String(totalPrice)
      },
    });

    console.log("✅ PaymentIntent created:", paymentIntent.id);

    return res.status(200).json({
      success: true,
      paymentIntentId: paymentIntent.id,
      amountCharged: totalPrice.toFixed(2),
      bookingLabel
    });

  } catch (err) {
    console.error("🔥 Checkout handler failed:", err);
    return res.status(500).json({ error: err.message });
  }
}