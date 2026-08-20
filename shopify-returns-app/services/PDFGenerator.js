const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFGenerator {
  static generateReturnLabel(returnRequest, shopName) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      
      const fileName = `return_label_${returnRequest.request_id}.pdf`;
      const dirPath = path.join(__dirname, '../public/labels');
      
      // Ensure directory exists
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      
      const filePath = path.join(dirPath, fileName);
      const stream = fs.createWriteStream(filePath);
      
      doc.pipe(stream);
      
      // Header
      doc.fontSize(24).text('Return Shipping Label', { align: 'center' });
      doc.moveDown();
      
      // Shop info
      doc.fontSize(16).text(`Shop: ${shopName}`, { align: 'left' });
      doc.fontSize(12).text(`Return ID: ${returnRequest.request_id}`);
      doc.text(`Date: ${new Date(returnRequest.created_at).toLocaleDateString()}`);
      doc.moveDown();
      
      // Customer info
      doc.fontSize(16).text('Customer Information', { underline: true });
      doc.fontSize(12).text(`Name: ${returnRequest.customer_name}`);
      doc.text(`Email: ${returnRequest.customer_email}`);
      doc.text(`Order ID: ${returnRequest.order_id}`);
      doc.moveDown();
      
      // Return items
      doc.fontSize(16).text('Items to Return', { underline: true });
      doc.fontSize(12);
      
      let yPosition = doc.y;
      returnRequest.items.forEach((item, index) => {
        doc.text(`${index + 1}. ${item.name} (Qty: ${item.quantity}) - $${item.price}`);
      });
      doc.moveDown();
      
      // Refund details
      doc.fontSize(16).text('Refund Details', { underline: true });
      doc.fontSize(12);
      doc.text(`Refund Amount: $${returnRequest.refund_amount.toFixed(2)}`);
      doc.text(`Shipping Cost: ${returnRequest.is_free_return ? 'FREE' : '$' + returnRequest.shipping_cost.toFixed(2)}`);
      doc.text(`Status: ${returnRequest.status.toUpperCase()}`);
      doc.moveDown();
      
      // Reason
      doc.fontSize(16).text('Return Reason', { underline: true });
      doc.fontSize(12).text(returnRequest.reason);
      doc.moveDown();
      
      // Barcode placeholder
      doc.fontSize(14).text('Tracking Number:', { underline: true });
      doc.fontSize(18).text(returnRequest.tracking_number || 'PENDING', { align: 'center' });
      doc.moveDown(2);
      
      // Instructions
      doc.fontSize(12).text('Instructions:', { underline: true });
      doc.fontSize(10).text('1. Print this label and attach it to your package.');
      doc.text('2. Drop off at any authorized shipping location.');
      doc.text('3. Keep your tracking number for reference.');
      doc.text('4. Refund will be processed within 5-7 business days after we receive the item.');
      
      // Footer
      doc.fontSize(10).text('Thank you for your business!', { align: 'center' });
      
      doc.end();
      
      stream.on('finish', () => {
        resolve({
          filePath,
          fileName,
          url: `/labels/${fileName}`
        });
      });
      
      stream.on('error', reject);
    });
  }
}

module.exports = PDFGenerator;
