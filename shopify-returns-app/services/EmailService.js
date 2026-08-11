const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendSupplierNotification(returnRequest, shopName) {
    const mailOptions = {
      from: process.env.SMTP_USER,
      to: process.env.SUPPLIER_EMAIL,
      subject: `New Return Request - Order #${returnRequest.order_id}`,
      html: `
        <h2>New Return Request Notification</h2>
        <p>A new return request has been submitted for your shop.</p>
        
        <h3>Return Details:</h3>
        <ul>
          <li><strong>Return ID:</strong> ${returnRequest.request_id}</li>
          <li><strong>Shop:</strong> ${shopName}</li>
          <li><strong>Order ID:</strong> ${returnRequest.order_id}</li>
          <li><strong>Customer:</strong> ${returnRequest.customer_name}</li>
          <li><strong>Customer Email:</strong> ${returnRequest.customer_email}</li>
        </ul>
        
        <h3>Items:</h3>
        <table border="1" cellpadding="5" cellspacing="0">
          <tr>
            <th>Product</th>
            <th>Quantity</th>
            <th>Price</th>
          </tr>
          ${returnRequest.items.map(item => `
            <tr>
              <td>${item.name}</td>
              <td>${item.quantity}</td>
              <td>$${item.price}</td>
            </tr>
          `).join('')}
        </table>
        
        <h3>Return Information:</h3>
        <ul>
          <li><strong>Reason:</strong> ${returnRequest.reason}</li>
          <li><strong>Refund Amount:</strong> $${returnRequest.refund_amount.toFixed(2)}</li>
          <li><strong>Shipping:</strong> ${returnRequest.is_free_return ? 'FREE' : '$' + returnRequest.shipping_cost.toFixed(2)}</li>
          <li><strong>Status:</strong> ${returnRequest.status.toUpperCase()}</li>
        </ul>
        
        <p>Please review this return request and take appropriate action.</p>
        
        <hr>
        <p><small>This is an automated notification from the Returns Management System.</small></p>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendCustomerConfirmation(returnRequest, shopName, labelUrl) {
    const mailOptions = {
      from: process.env.SMTP_USER,
      to: returnRequest.customer_email,
      subject: `Return Request Confirmation - Order #${returnRequest.order_id}`,
      html: `
        <h2>Return Request Confirmed</h2>
        <p>Thank you for submitting your return request. Here are the details:</p>
        
        <h3>Return Details:</h3>
        <ul>
          <li><strong>Return ID:</strong> ${returnRequest.request_id}</li>
          <li><strong>Order ID:</strong> ${returnRequest.order_id}</li>
          <li><strong>Refund Amount:</strong> $${returnRequest.refund_amount.toFixed(2)}</li>
        </ul>
        
        <h3>Next Steps:</h3>
        <ol>
          <li>Download and print your return shipping label: <a href="${labelUrl}">Download Label</a></li>
          <li>Pack the items securely</li>
          <li>Attach the label and drop off at any authorized shipping location</li>
          <li>Your refund will be processed within 5-7 business days after we receive the item</li>
        </ol>
        
        <p>If you have any questions, please contact our support team.</p>
        
        <hr>
        <p><small>Thank you for shopping with ${shopName}!</small></p>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Confirmation email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending confirmation email:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
