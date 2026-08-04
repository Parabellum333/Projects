const Cart = require('../models/Cart');
const EmailService = require('../services/EmailService');
const SMSService = require('../services/SMSService');

class CronService {
  constructor() {
    this.initialized = false;
  }

  async startCronJobs() {
    if (this.initialized) {
      console.log('Cron jobs already running');
      return;
    }

    const cron = require('node-cron');
    const Shop = require('../models/Shop');

    console.log('Starting cron jobs for cart recovery...');

    // Run every 15 minutes to check for carts that need emails/SMS
    cron.schedule('*/15 * * * *', async () => {
      console.log('Running scheduled cart recovery check...');
      
      try {
        const shops = await Shop.getAll();
        
        for (const shop of shops) {
          await this.processEmail1(shop.id);
          await this.processEmail2(shop.id);
          await this.processEmail3(shop.id);
          await this.processSMS(shop.id);
        }
      } catch (error) {
        console.error('Error in cron job:', error);
      }
    });

    this.initialized = true;
    console.log('Cron jobs started successfully');
  }

  async processEmail1(shopId) {
    const carts = await Cart.getCartsForEmail1(shopId);
    
    for (const cart of carts) {
      console.log(`Sending email 1 to ${cart.customer_email} for cart ${cart.cart_id}`);
      await EmailService.sendRecoveryEmail1(shopId, cart);
    }

    if (carts.length > 0) {
      console.log(`Sent ${carts.length} email(s) #1`);
    }
  }

  async processEmail2(shopId) {
    const carts = await Cart.getCartsForEmail2(shopId);
    
    for (const cart of carts) {
      console.log(`Sending email 2 to ${cart.customer_email} for cart ${cart.cart_id}`);
      await EmailService.sendRecoveryEmail2(shopId, cart);
    }

    if (carts.length > 0) {
      console.log(`Sent ${carts.length} email(s) #2`);
    }
  }

  async processEmail3(shopId) {
    const carts = await Cart.getCartsForEmail3(shopId);
    
    for (const cart of carts) {
      console.log(`Sending email 3 to ${cart.customer_email} for cart ${cart.cart_id}`);
      await EmailService.sendRecoveryEmail3(shopId, cart);
    }

    if (carts.length > 0) {
      console.log(`Sent ${carts.length} email(s) #3`);
    }
  }

  async processSMS(shopId) {
    const carts = await Cart.getCartsForSMS(shopId);
    
    for (const cart of carts) {
      console.log(`Sending SMS to ${cart.customer_phone} for cart ${cart.cart_id}`);
      await SMSService.sendRecoverySMS(shopId, cart);
    }

    if (carts.length > 0) {
      console.log(`Sent ${carts.length} SMS message(s)`);
    }
  }
}

module.exports = new CronService();
