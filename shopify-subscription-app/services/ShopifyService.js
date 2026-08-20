const shopify = require('../config/shopify');
const SubscriptionModel = require('../models/Subscription');
const CustomerModel = require('../models/Customer');

class ShopifyService {
  constructor(shopDomain, accessToken) {
    this.shopDomain = shopDomain;
    this.accessToken = accessToken;
    this.session = {
      shop: shopDomain,
      accessToken: accessToken,
      isOnline: false,
    };
  }

  async getProducts() {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/products.json`, {
        method: 'GET',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.products;
    } catch (error) {
      console.error('Error fetching products:', error);
      throw error;
    }
  }

  async getProduct(productId) {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/products/${productId}.json`, {
        method: 'GET',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.product;
    } catch (error) {
      console.error('Error fetching product:', error);
      throw error;
    }
  }

  async getCustomers() {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/customers.json`, {
        method: 'GET',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.customers;
    } catch (error) {
      console.error('Error fetching customers:', error);
      throw error;
    }
  }

  async getCustomer(customerId) {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/customers/${customerId}.json`, {
        method: 'GET',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.customer;
    } catch (error) {
      console.error('Error fetching customer:', error);
      throw error;
    }
  }

  async createDraftOrder(customerId, lineItems) {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/draft_orders.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          draft_order: {
            customer_id: customerId,
            line_items: lineItems,
            send_invoice: false,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.draft_order;
    } catch (error) {
      console.error('Error creating draft order:', error);
      throw error;
    }
  }

  async createRecurringBilling(subscriptionData) {
    // Note: This is a simplified version. In production, you'd use Shopify's Billing API
    // with proper subscription contracts
    try {
      // For now, we'll create a selling plan group which is the modern way
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `
            mutation sellingPlanGroupCreate($input: SellingPlanGroupInput!) {
              sellingPlanGroupCreate(input: $input) {
                sellingPlanGroup {
                  id
                  name
                }
                userErrors {
                  field
                  message
                }
              }
            }
          `,
          variables: {
            input: {
              name: `Subscription for ${subscriptionData.product_id}`,
              sellingPlans: [
                {
                  name: `${subscriptionData.frequency} subscription`,
                  description: `Subscribe and save ${subscriptionData.discount_percent}%`,
                  billingPolicy: {
                    frequency: this.getFrequencyType(subscriptionData.frequency),
                  },
                  pricingPolicies: [
                    {
                      adjustQuantityPricing: {
                        priceAdjustments: [
                          {
                            adjustmentValue: {
                              percentageOff: subscriptionData.discount_percent,
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              ],
              variants: [{ id: subscriptionData.variant_id }],
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data.sellingPlanGroupCreate;
    } catch (error) {
      console.error('Error creating recurring billing:', error);
      throw error;
    }
  }

  getFrequencyType(frequency) {
    switch (frequency) {
      case 'weekly':
        return 'WEEKLY';
      case 'bimonthly':
        return 'EVERY_TWO_WEEKS';
      case 'monthly':
        return 'MONTHLY';
      default:
        return 'MONTHLY';
    }
  }

  async cancelSubscription(subscriptionId) {
    // Cancel the subscription in Shopify
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `
            mutation subscriptionContractCancel($id: ID!) {
              subscriptionContractCancel(id: $id) {
                subscriptionContract {
                  id
                  status
                }
                userErrors {
                  field
                  message
                }
              }
            }
          `,
          variables: {
            id: subscriptionId,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data.subscriptionContractCancel;
    } catch (error) {
      console.error('Error canceling subscription:', error);
      throw error;
    }
  }

  async pauseSubscription(subscriptionId) {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `
            mutation subscriptionContractPause($id: ID!, $pause: SubscriptionContractPauseInput!) {
              subscriptionContractPause(id: $id, pause: $pause) {
                subscriptionContract {
                  id
                  status
                }
                userErrors {
                  field
                  message
                }
              }
            }
          `,
          variables: {
            id: subscriptionId,
            pause: {
              behavior: 'SKIP',
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data.subscriptionContractPause;
    } catch (error) {
      console.error('Error pausing subscription:', error);
      throw error;
    }
  }

  async resumeSubscription(subscriptionId) {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/2023-10/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `
            mutation subscriptionContractResume($id: ID!) {
              subscriptionContractResume(id: $id) {
                subscriptionContract {
                  id
                  status
                }
                userErrors {
                  field
                  message
                }
              }
            }
          `,
          variables: {
            id: subscriptionId,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data.subscriptionContractResume;
    } catch (error) {
      console.error('Error resuming subscription:', error);
      throw error;
    }
  }
}

module.exports = ShopifyService;
