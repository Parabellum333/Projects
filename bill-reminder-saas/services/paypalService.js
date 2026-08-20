const paypal = require('@paypal/checkout-server-sdk');

function getEnvironment() {
  return process.env.PAYPAL_MODE === 'production'
    ? paypal.core.LiveEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET)
    : paypal.core.SandboxEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET);
}

function getClient() {
  const environment = getEnvironment();
  return new paypal.core.PayPalHttpClient(environment);
}

async function createOrder(amount, currency, description, billId) {
  const client = getClient();
  
  const request = new paypal.orders.OrdersCreateRequest();
  request.prefer("return=representation");
  request.requestBody({
    intent: 'CAPTURE',
    purchase_units: [{
      amount: {
        currency_code: currency.toUpperCase(),
        value: amount.toFixed(2)
      },
      description: description,
      custom_id: billId.toString()
    }],
    application_context: {
      return_url: `${process.env.APP_URL}/bills/${billId}/paypal/success`,
      cancel_url: `${process.env.APP_URL}/bills/${billId}/paypal/cancel`
    }
  });

  try {
    const response = await client.execute(request);
    const approvalUrl = response.result.links.find(link => link.rel === 'approve')?.href;
    
    return { 
      success: true, 
      orderId: response.result.id,
      approvalUrl 
    };
  } catch (error) {
    console.error('Error creating PayPal order:', error);
    return { success: false, error: error.message };
  }
}

async function captureOrder(orderId) {
  const client = getClient();
  
  const request = new paypal.orders.OrdersCaptureRequest(orderId);
  request.requestBody({});

  try {
    const response = await client.execute(request);
    return { 
      success: true, 
      captureId: response.result.id,
      status: response.result.status,
      amount: response.result.purchase_units[0]?.payments?.captures[0]?.amount?.value
    };
  } catch (error) {
    console.error('Error capturing PayPal order:', error);
    return { success: false, error: error.message };
  }
}

async function getOrderDetails(orderId) {
  const client = getClient();
  
  const request = new paypal.orders.OrdersGetRequest(orderId);

  try {
    const response = await client.execute(request);
    return { 
      success: true, 
      order: response.result
    };
  } catch (error) {
    console.error('Error getting PayPal order details:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  createOrder,
  captureOrder,
  getOrderDetails,
  getClient
};
