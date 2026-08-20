const axios = require('axios');

class OrderService {
  constructor(shopDomain, accessToken) {
    this.shopDomain = shopDomain;
    this.accessToken = accessToken;
    this.baseUrl = `https://${shopDomain}/admin/api/2023-10`;
    this.headers = {
      'X-Shopify-Access-Token': accessToken,
      'Content-Type': 'application/json'
    };
  }

  // Get all orders
  async getOrders(filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.limit) params.append('limit', filters.limit);
      
      const response = await axios.get(
        `${this.baseUrl}/orders.json?${params.toString()}`,
        { headers: this.headers }
      );
      return { success: true, data: response.data.orders };
    } catch (error) {
      console.error('Error getting orders:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Get single order
  async getOrder(orderId) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/orders/${orderId}.json`,
        { headers: this.headers }
      );
      return { success: true, data: response.data.order };
    } catch (error) {
      console.error('Error getting order:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Fulfill order (send to supplier)
  async fulfillOrder(orderId, lineItems, trackingInfo = {}) {
    try {
      const fulfillment = {
        line_items_by_id: lineItems.reduce((acc, item) => {
          acc[item.id] = item.quantity;
          return acc;
        }, {}),
        notify_customer: true
      };

      if (trackingInfo.tracking_number) {
        fulfillment.tracking_info = {
          number: trackingInfo.tracking_number,
          url: trackingInfo.tracking_url || '',
          company: trackingInfo.tracking_company || 'Supplier'
        };
      }

      const response = await axios.post(
        `${this.baseUrl}/orders/${orderId}/fulfillments.json`,
        { fulfillment },
        { headers: this.headers }
      );
      return { success: true, data: response.data.fulfillment };
    } catch (error) {
      console.error('Error fulfilling order:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Update order note (for supplier instructions)
  async updateOrderNote(orderId, note) {
    try {
      const response = await axios.put(
        `${this.baseUrl}/orders/${orderId}.json`,
        { order: { note } },
        { headers: this.headers }
      );
      return { success: true, data: response.data.order };
    } catch (error) {
      console.error('Error updating order note:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Add tracking to order
  async addTracking(orderId, trackingNumber, trackingUrl, carrier) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/orders/${orderId}/fulfillments.json`,
        {
          fulfillment: {
            tracking_info: {
              number: trackingNumber,
              url: trackingUrl,
              company: carrier
            },
            notify_customer: true
          }
        },
        { headers: this.headers }
      );
      return { success: true, data: response.data.fulfillment };
    } catch (error) {
      console.error('Error adding tracking:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Get fulfillment services
  async getFulfillmentServices() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/fulfillment_services.json`,
        { headers: this.headers }
      );
      return { success: true, data: response.data.fulfillment_services };
    } catch (error) {
      console.error('Error getting fulfillment services:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Create draft order for supplier
  async createDraftOrder(orderData) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/draft_orders.json`,
        { draft_order: orderData },
        { headers: this.headers }
      );
      return { success: true, data: response.data.draft_order };
    } catch (error) {
      console.error('Error creating draft order:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }
}

module.exports = OrderService;
