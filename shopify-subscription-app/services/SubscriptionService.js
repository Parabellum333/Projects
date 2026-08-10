const SubscriptionModel = require('../models/Subscription');
const ShopifyService = require('./ShopifyService');

class SubscriptionService {
  async createSubscription(shopId, shopDomain, accessToken, subscriptionData) {
    const shopifyService = new ShopifyService(shopDomain, accessToken);
    
    // Create subscription in database
    const newSubscription = await SubscriptionModel.create({
      ...subscriptionData,
      shop_id: shopId,
    });

    // Log the action
    await SubscriptionModel.logAction(newSubscription.id, 'CREATED', subscriptionData);

    return newSubscription;
  }

  async getSubscriptionsByShop(shopId) {
    return await SubscriptionModel.findByShopId(shopId);
  }

  async getActiveSubscriptionsByShop(shopId) {
    return await SubscriptionModel.getActiveByShop(shopId);
  }

  async getSubscriptionById(id) {
    return await SubscriptionModel.findById(id);
  }

  async pauseSubscription(id, shopDomain, accessToken) {
    const subscription = await SubscriptionModel.findById(id);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    const shopifyService = new ShopifyService(shopDomain, accessToken);
    
    // Pause in Shopify
    if (subscription.shopify_subscription_id) {
      await shopifyService.pauseSubscription(subscription.shopify_subscription_id);
    }

    // Update status in database
    await SubscriptionModel.updateStatus(id, 'paused');
    await SubscriptionModel.logAction(id, 'PAUSED', {});

    return true;
  }

  async resumeSubscription(id, shopDomain, accessToken) {
    const subscription = await SubscriptionModel.findById(id);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    const shopifyService = new ShopifyService(shopDomain, accessToken);
    
    // Resume in Shopify
    if (subscription.shopify_subscription_id) {
      await shopifyService.resumeSubscription(subscription.shopify_subscription_id);
    }

    // Update status in database
    await SubscriptionModel.updateStatus(id, 'active');
    await SubscriptionModel.logAction(id, 'RESUMED', {});

    return true;
  }

  async cancelSubscription(id, shopDomain, accessToken) {
    const subscription = await SubscriptionModel.findById(id);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    const shopifyService = new ShopifyService(shopDomain, accessToken);
    
    // Cancel in Shopify
    if (subscription.shopify_subscription_id) {
      await shopifyService.cancelSubscription(subscription.shopify_subscription_id);
    }

    // Update status in database
    await SubscriptionModel.updateStatus(id, 'cancelled');
    await SubscriptionModel.logAction(id, 'CANCELLED', {});

    return true;
  }

  async updateFrequency(id, frequency, shopDomain, accessToken) {
    const subscription = await SubscriptionModel.findById(id);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    // Calculate next charge date based on frequency
    const nextChargeDate = this.calculateNextChargeDate(frequency);

    // Update in database
    await SubscriptionModel.updateFrequency(id, frequency, nextChargeDate);
    await SubscriptionModel.logAction(id, 'FREQUENCY_UPDATED', { frequency });

    return true;
  }

  calculateNextChargeDate(frequency) {
    const now = new Date();
    switch (frequency) {
      case 'weekly':
        now.setDate(now.getDate() + 7);
        break;
      case 'bimonthly':
        now.setDate(now.getDate() + 14);
        break;
      case 'monthly':
        now.setMonth(now.getMonth() + 1);
        break;
      default:
        now.setMonth(now.getMonth() + 1);
    }
    return now.toISOString().split('T')[0];
  }

  async processDueSubscriptions() {
    const dueSubscriptions = await SubscriptionModel.getDueForCharging();
    
    for (const subscription of dueSubscriptions) {
      try {
        // Get shop information
        const ShopModel = require('../models/Shop');
        const shop = await ShopModel.findById(subscription.shop_id);
        
        if (!shop || !shop.is_active) {
          continue;
        }

        const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);
        
        // Process the charge (create order)
        // This is simplified - in production you'd use proper billing API
        console.log(`Processing subscription ${subscription.id} for shop ${shop.shop_domain}`);
        
        // Update next charge date
        const nextChargeDate = this.calculateNextChargeDate(subscription.frequency);
        await SubscriptionModel.updateNextChargeDate(subscription.id, nextChargeDate);
        await SubscriptionModel.logAction(subscription.id, 'CHARGE_PROCESSED', { 
          next_charge_date: nextChargeDate 
        });
        
      } catch (error) {
        console.error(`Error processing subscription ${subscription.id}:`, error);
        await SubscriptionModel.logAction(subscription.id, 'CHARGE_FAILED', { 
          error: error.message 
        });
      }
    }

    return dueSubscriptions.length;
  }

  async calculateMRR(shopId) {
    const subscriptions = await SubscriptionModel.getActiveByShop(shopId);
    
    let mrr = 0;
    for (const sub of subscriptions) {
      const monthlyValue = this.getMonthlyValue(sub);
      mrr += monthlyValue;
    }

    return mrr;
  }

  getMonthlyValue(subscription) {
    // This would need product price data from Shopify
    // For now, return a placeholder calculation
    const basePrice = 100; // Placeholder
    const discount = subscription.discount_percent || 10;
    const discountedPrice = basePrice * (1 - discount / 100);

    switch (subscription.frequency) {
      case 'weekly':
        return discountedPrice * 4.33; // Average weeks per month
      case 'bimonthly':
        return discountedPrice * 2.17; // Average bi-weeks per month
      case 'monthly':
        return discountedPrice;
      default:
        return discountedPrice;
    }
  }
}

module.exports = new SubscriptionService();
