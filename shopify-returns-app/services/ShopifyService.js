const shopify = require('../config/shopify');

class ShopifyService {
  constructor(session) {
    this.session = session;
  }

  async getOrder(orderId) {
    const response = await shopify.clients.restResources[this.session.apiVersion].Order.get({
      session: this.session,
      id: orderId,
    });
    return response.data;
  }

  async getCustomer(customerId) {
    const response = await shopify.clients.restResources[this.session.apiVersion].Customer.get({
      session: this.session,
      id: customerId,
    });
    return response.data;
  }

  async createRefund(orderId, refundData) {
    const response = await shopify.clients.restResources[this.session.apiVersion].Refund.post({
      session: this.session,
      order_id: orderId,
      refund: refundData,
    });
    return response.data;
  }

  async getShop() {
    const response = await shopify.clients.restResources[this.session.apiVersion].Shop.get({
      session: this.session,
    });
    return response.data;
  }

  async getOrdersByCustomer(customerId) {
    const response = await shopify.clients.restResources[this.session.apiVersion].Order.get({
      session: this.session,
      customer_id: customerId,
    });
    return response.data;
  }
}

module.exports = ShopifyService;
