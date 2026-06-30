import stripe from "../../lib/stripe";

// ---------------- HELPERS ----------------

function getPricePerClass(format) {
  if (format === "Online") return 15;
  if (format === "In-Studio") return 25;
  return 0;
}

function calculateTotal(format, quantity) {
  const pricePerClass = getPricePerClass(format);
  return pricePerClass * quantity;
}

function buildMembershipName(format, quantity) {
  const classText =
    quantity === 1
      ? "1 Group Class"
      : `${quantity} Group Classes`;

  return `${classText} / Drop-In / ${format}`;
}

// ---------------- HANDLER ----------------

export default async function handler(req, res) {
  console.log("🟢 Checkout API called:", req.method);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      name,
      email,
      phone,
      paymentMethodId,
      learningFormat,
      selectedQuantity,
      address,
    } = req.body;

    const format = learningFormat;
    const quantity = Number(selectedQuantity);

    // ---------------- VALIDATION ----------------
    if (!email || !paymentMethodId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (!format || !quantity || quantity <= 0) {
      return res.status(400).json({
        error: "Missing or invalid selection data",
      });
    }

    // ---------------- PRICE CALCULATION ----------------
    const totalPrice = calculateTotal(format, quantity);
    const membership_name = buildMembershipName(format, quantity);

    console.log("💰 Total Price:", totalPrice);
    console.log("🧾 Membership Name:", membership_name);

    // -----------------------------------
    // FIND OR CREATE CUSTOMER
    // -----------------------------------
    let customer;

    const existingCustomers = await stripe.customers.list({
      email,
      limit: 1,
    });

    if (existingCustomers.data.length > 0) {
      customer = existingCustomers.data[0];

      await stripe.customers.update(customer.id, {
        name,
        phone,
        address: {
          line1: address?.line1 || "",
          line2: address?.line2 || "",
          city: address?.city || "",
          state: address?.state || "",
          postal_code: address?.postal_code || "",
          country: address?.country || "",
        },
      });

      console.log("🔁 Reusing existing customer:", customer.id);
    } else {
      customer = await stripe.customers.create({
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
      });

      console.log("🆕 Created new customer:", customer.id);
    }

    // -----------------------------------
    // PAYMENT METHOD
    // -----------------------------------
    const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);

    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customer.id,
    });

    await stripe.customers.update(customer.id, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    // -----------------------------------
    // PAYMENT INTENT
    // -----------------------------------
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalPrice * 100),
      currency: "usd",
      customer: customer.id,
      payment_method: paymentMethodId,
      confirm: true,

      description: membership_name,

      setup_future_usage: "off_session",

      automatic_payment_methods: {
        enabled: true,
        allow_redirects: "never",
      },

      metadata: {
        payment_type: "drop_ins",
        format,
        quantity: String(quantity),
        membership_name,
      },
    });

    console.log("✅ Payment successful:", paymentIntent.id);

    return res.status(200).json({
      success: true,
      paymentIntentId: paymentIntent.id,
      amountCharged: totalPrice.toFixed(2),
      membership_name,
      customerId: customer.id,
    });

  } catch (err) {
    console.error("🔥 Checkout failed:", err);
    return res.status(500).json({ error: err.message });
  }
}