const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

/**
 * Create email transporter
 */
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

/**
 * Send order documents to supplier via email
 */
async function sendToSupplierEmail(order) {
  try {
    const transporter = createTransporter();
    
    // Prepare attachments
    const attachments = [];
    
    if (order.invoice_pdf) {
      const invoicePath = path.join(__dirname, '../../public', order.invoice_pdf);
      if (fs.existsSync(invoicePath)) {
        attachments.push({
          filename: `invoice-${order.order_number}.pdf`,
          path: invoicePath
        });
      }
    }
    
    if (order.label_pdf) {
      const labelPath = path.join(__dirname, '../../public', order.label_pdf);
      if (fs.existsSync(labelPath)) {
        attachments.push({
          filename: `label-${order.order_number}.pdf`,
          path: labelPath
        });
      }
    }
    
    if (order.card_pdf) {
      const cardPath = path.join(__dirname, '../../public', order.card_pdf);
      if (fs.existsSync(cardPath)) {
        attachments.push({
          filename: `card-${order.order_number}.pdf`,
          path: cardPath
        });
      }
    }
    
    // Send email
    const info = await transporter.sendMail({
      from: `"Shopify Branding App" <${process.env.SMTP_USER}>`,
      to: process.env.SUPPLIER_EMAIL || 'supplier@example.com',
      subject: `New Order #${order.order_number} - Branding Documents`,
      html: `
        <h2>New Order for Fulfillment</h2>
        <p><strong>Order Number:</strong> #${order.order_number}</p>
        <p><strong>Customer:</strong> ${order.customer_name || 'N/A'}</p>
        <p><strong>Email:</strong> ${order.customer_email || 'N/A'}</p>
        <p><strong>Shipping Address:</strong> ${order.shipping_address || 'N/A'}</p>
        <p><strong>Total:</strong> ${order.currency} ${order.total_price}</p>
        <br>
        <p>Please find attached the following documents:</p>
        <ul>
          <li>Custom Invoice with branding</li>
          <li>Shipping Label with branding</li>
          <li>Thank You Card</li>
        </ul>
        <br>
        <p><em>This is an automated message from Shopify Branding App.</em></p>
      `,
      attachments: attachments
    });
    
    return {
      success: true,
      response: `Email sent successfully. Message ID: ${info.messageId}`
    };
  } catch (error) {
    console.error('Send email error:', error);
    return {
      success: false,
      response: error.message
    };
  }
}

/**
 * Send order documents to supplier via API
 */
async function sendToSupplierAPI(order) {
  try {
    const supplierApiUrl = process.env.SUPPLIER_API_URL;
    
    if (!supplierApiUrl) {
      throw new Error('SUPPLIER_API_URL not configured');
    }
    
    // Prepare form data with files
    const FormData = require('form-data');
    const form = new FormData();
    
    form.append('order_number', order.order_number.toString());
    form.append('customer_name', order.customer_name || '');
    form.append('customer_email', order.customer_email || '');
    form.append('shipping_address', order.shipping_address || '');
    form.append('total_price', order.total_price.toString());
    form.append('currency', order.currency || 'USD');
    
    // Add PDF files
    if (order.invoice_pdf) {
      const invoicePath = path.join(__dirname, '../../public', order.invoice_pdf);
      if (fs.existsSync(invoicePath)) {
        form.append('invoice', fs.createReadStream(invoicePath), {
          filename: `invoice-${order.order_number}.pdf`
        });
      }
    }
    
    if (order.label_pdf) {
      const labelPath = path.join(__dirname, '../../public', order.label_pdf);
      if (fs.existsSync(labelPath)) {
        form.append('label', fs.createReadStream(labelPath), {
          filename: `label-${order.order_number}.pdf`
        });
      }
    }
    
    if (order.card_pdf) {
      const cardPath = path.join(__dirname, '../../public', order.card_pdf);
      if (fs.existsSync(cardPath)) {
        form.append('card', fs.createReadStream(cardPath), {
          filename: `card-${order.order_number}.pdf`
        });
      }
    }
    
    // Send POST request
    const response = await fetch(supplierApiUrl, {
      method: 'POST',
      body: form,
      headers: form.getHeaders()
    });
    
    const responseData = await response.json();
    
    if (response.ok) {
      return {
        success: true,
        response: JSON.stringify(responseData)
      };
    } else {
      throw new Error(`API responded with status ${response.status}: ${JSON.stringify(responseData)}`);
    }
  } catch (error) {
    console.error('Send API error:', error);
    return {
      success: false,
      response: error.message
    };
  }
}

module.exports = {
  sendToSupplierEmail,
  sendToSupplierAPI
};
