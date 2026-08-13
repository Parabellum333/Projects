const Stripe = require('stripe');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function createCustomer(email, name) {
  try {
    const customer = await stripe.customers.create({
      email: email,
      name: name,
      metadata: {
        source: 'bill-reminder-saas'
      }
    });
    return { success: true, customer };
  } catch (error) {
    console.error('Error creating Stripe customer:', error);
    return { success: false, error: error.message };
  }
}

async function createPaymentLink(amount, currency, customerId, billId, description) {
  try {
    const product = await stripe.products.create({
      name: description,
      metadata: {
        bill_id: billId
      }
    });

    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: Math.round(amount * 100),
      currency: currency.toLowerCase(),
    });

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{
        price: price.id,
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${process.env.APP_URL}/bills/${billId}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.APP_URL}/bills/${billId}/cancel`,
      metadata: {
        bill_id: billId
      }
    });

    return { success: true, url: session.url, sessionId: session.id };
  } catch (error) {
    console.error('Error creating payment link:', error);
    return { success: false, error: error.message };
  }
}

async function createSubscription(customerId, priceId = 'price_123456') {
  try {
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{
        price: priceId,
      }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
    });

    return { success: true, subscription };
  } catch (error) {
    console.error('Error creating subscription:', error);
    return { success: false, error: error.message };
  }
}

async function getSubscription(subscriptionId) {
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return { success: true, subscription };
  } catch (error) {
    console.error('Error getting subscription:', error);
    return { success: false, error: error.message };
  }
}

async function cancelSubscription(subscriptionId) {
  try {
    const subscription = await stripe.subscriptions.cancel(subscriptionId);
    return { success: true, subscription };
  } catch (error) {
    console.error('Error canceling subscription:', error);
    return { success: false, error: error.message };
  }
}

async function verifySession(sessionId) {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return { success: true, session };
  } catch (error) {
    console.error('Error verifying session:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  stripe,
  createCustomer,
  createPaymentLink,
  createSubscription,
  getSubscription,
  cancelSubscription,
  verifySession
};
