const express = require('express');
const router = express.Router();
const db = require('../config/database');
const stripeService = require('../services/stripeService');
const paypalService = require('../services/paypalService');

// Stripe webhook handler
router.post('/stripe/webhook', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  try {
    // In production, verify webhook signature
    // const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    
    const event = req.body;
    
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        
        if (session.metadata.bill_id) {
          // Bill payment completed
          await new Promise((resolve, reject) => {
            db.run(
              `UPDATE bills SET status = 'paid', updated_at = datetime('now') WHERE id = ?`,
              [session.metadata.bill_id],
              (err) => err ? reject(err) : resolve()
            );
          });
          
          // Log payment
          await new Promise((resolve, reject) => {
            db.run(
              `INSERT INTO payment_history (user_id, amount, currency, payment_method, transaction_id, status)
               SELECT user_id, ?, ?, 'stripe', ?, 'completed' FROM bills WHERE id = ?`,
              [session.amount_total / 100, session.currency.toUpperCase(), session.id, session.metadata.bill_id],
              (err) => err ? reject(err) : resolve()
            );
          });
        }
        break;
        
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        // Handle subscription changes
        console.log('Subscription event:', event.type);
        break;
    }
    
    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(400).send(`Webhook Error: ${error.message}`);
  }
});

// Stripe success handler
router.get('/stripe/success', async (req, res) => {
  const { session_id, bill_id } = req.query;
  
  try {
    const result = await stripeService.verifySession(session_id);
    
    if (result.success && result.session.payment_status === 'paid') {
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE bills SET status = 'paid', updated_at = datetime('now') WHERE id = ?`,
          [bill_id],
          (err) => err ? reject(err) : resolve()
        );
      });
      
      res.render('payment/success', { 
        message: 'Payment completed successfully!',
        redirectUrl: '/dashboard/bills'
      });
    } else {
      res.render('payment/error', { 
        message: 'Payment verification failed'
      });
    }
  } catch (error) {
    console.error('Stripe success error:', error);
    res.render('payment/error', { 
      message: 'An error occurred during payment verification'
    });
  }
});

// Stripe cancel handler
router.get('/stripe/cancel', (req, res) => {
  res.render('payment/cancel', {
    message: 'Payment was cancelled',
    redirectUrl: '/dashboard/bills'
  });
});

// PayPal success handler
router.get('/paypal/success/:bill_id', async (req, res) => {
  const { bill_id } = req.params;
  const { token, PayerID } = req.query;
  
  try {
    const result = await paypalService.captureOrder(token);
    
    if (result.success) {
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE bills SET status = 'paid', updated_at = datetime('now') WHERE id = ?`,
          [bill_id],
          (err) => err ? reject(err) : resolve()
        );
      });
      
      // Log payment
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO payment_history (user_id, amount, currency, payment_method, transaction_id, status)
           SELECT user_id, ?, currency, 'paypal', ?, 'completed' FROM bills WHERE id = ?`,
          [result.amount, result.captureId, bill_id],
          (err) => err ? reject(err) : resolve()
        );
      });
      
      res.render('payment/success', { 
        message: 'PayPal payment completed successfully!',
        redirectUrl: '/dashboard/bills'
      });
    } else {
      res.render('payment/error', { 
        message: 'PayPal payment capture failed'
      });
    }
  } catch (error) {
    console.error('PayPal success error:', error);
    res.render('payment/error', { 
      message: 'An error occurred during PayPal payment'
    });
  }
});

// PayPal cancel handler
router.get('/paypal/cancel/:bill_id', (req, res) => {
  res.render('payment/cancel', {
    message: 'PayPal payment was cancelled',
    redirectUrl: '/dashboard/bills'
  });
});

module.exports = router;
