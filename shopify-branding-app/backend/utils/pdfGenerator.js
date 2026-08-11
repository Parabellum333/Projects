const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generate Invoice PDF
 */
async function generateInvoicePDF(order, items, branding) {
  return new Promise((resolve, reject) => {
    try {
      const outputDir = path.join(__dirname, '../../public/uploads/invoices');
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      
      const fileName = `invoice-${order.order_number}.pdf`;
      const filePath = path.join(outputDir, fileName);
      const publicPath = `/uploads/invoices/${fileName}`;
      
      const doc = new PDFDocument({ 
        size: 'A4', 
        margins: { top: 50, bottom: 50, left: 50, right: 50 } 
      });
      const stream = fs.createWriteStream(filePath);
      
      doc.pipe(stream);
      
      // Parse colors
      const colors = branding ? JSON.parse(branding.brand_colors || '{}') : {};
      const primaryColor = colors.primary || '#000000';
      
      // Add logo if exists
      if (branding && branding.logo_path) {
        const logoFullPath = path.join(__dirname, '../../public', branding.logo_path);
        if (fs.existsSync(logoFullPath)) {
          doc.image(logoFullPath, 50, 50, { width: 150 });
        }
      }
      
      // Invoice header
      doc.fontSize(24).fillColor(primaryColor).text('INVOICE', { align: 'right' });
      doc.moveDown();
      
      // Order info
      doc.fontSize(12).fillColor('#333');
      doc.text(`Order Number: #${order.order_number}`, { align: 'right' });
      doc.text(`Date: ${new Date(order.created_at).toLocaleDateString()}`, { align: 'right' });
      doc.moveDown(2);
      
      // Customer info
      doc.fontSize(14).fillColor(primaryColor).text('Bill To:', { underline: true });
      doc.moveDown();
      doc.fontSize(11).fillColor('#333');
      doc.text(`Name: ${order.customer_name || 'N/A'}`);
      doc.text(`Email: ${order.customer_email || 'N/A'}`);
      doc.text(`Shipping: ${order.shipping_address || 'N/A'}`);
      doc.moveDown(2);
      
      // Items table header
      const startY = doc.y;
      doc.fontSize(12).fillColor(primaryColor);
      doc.text('Item', 50, startY, { width: 250, align: 'left' });
      doc.text('Qty', 300, startY, { width: 50, align: 'center' });
      doc.text('Price', 350, startY, { width: 80, align: 'right' });
      doc.text('Total', 430, startY, { width: 80, align: 'right' });
      
      // Draw line
      doc.moveTo(50, startY + 20).lineTo(510, startY + 20).strokeColor(primaryColor).stroke();
      
      // Items
      let y = startY + 40;
      doc.fontSize(11).fillColor('#333');
      
      items.forEach((item) => {
        const itemTotal = (item.quantity || 1) * parseFloat(item.price || item.price_set?.shop_money?.amount || 0);
        
        doc.text(item.title || 'Product', 50, y, { width: 250, align: 'left' });
        doc.text(item.quantity || 1, 300, y, { width: 50, align: 'center' });
        doc.text(`${order.currency} ${(item.price || item.price_set?.shop_money?.amount || 0).toFixed(2)}`, 350, y, { width: 80, align: 'right' });
        doc.text(`${order.currency} ${itemTotal.toFixed(2)}`, 430, y, { width: 80, align: 'right' });
        
        y += 25;
      });
      
      // Total
      doc.moveTo(50, y).lineTo(510, y).strokeColor(primaryColor).stroke();
      y += 20;
      doc.fontSize(14).fillColor(primaryColor);
      doc.text('Total:', 350, y, { width: 80, align: 'right' });
      doc.text(`${order.currency} ${parseFloat(order.total_price).toFixed(2)}`, 430, y, { width: 80, align: 'right' });
      
      // Thank you message
      y += 60;
      if (branding && branding.thank_you_message) {
        doc.fontSize(12).fillColor('#666').text(branding.thank_you_message, 50, y, { 
          width: 460, 
          align: 'center',
          italic: true
        });
      }
      
      doc.end();
      
      stream.on('finish', () => {
        resolve(publicPath);
      });
      
      stream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Generate Shipping Label PDF
 */
async function generateLabelPDF(order, branding) {
  return new Promise((resolve, reject) => {
    try {
      const outputDir = path.join(__dirname, '../../public/uploads/labels');
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      
      const fileName = `label-${order.order_number}.pdf`;
      const filePath = path.join(outputDir, fileName);
      const publicPath = `/uploads/labels/${fileName}`;
      
      const doc = new PDFDocument({ 
        size: [600, 400], 
        margins: { top: 30, bottom: 30, left: 30, right: 30 } 
      });
      const stream = fs.createWriteStream(filePath);
      
      doc.pipe(stream);
      
      // Parse colors
      const colors = branding ? JSON.parse(branding.brand_colors || '{}') : {};
      const primaryColor = colors.primary || '#000000';
      
      // Header with branding
      doc.fontSize(18).fillColor(primaryColor).text('SHIPPING LABEL', { align: 'center' });
      doc.moveDown();
      
      // Logo if exists
      if (branding && branding.logo_path) {
        const logoFullPath = path.join(__dirname, '../../public', branding.logo_path);
        if (fs.existsSync(logoFullPath)) {
          doc.image(logoFullPath, 250, 70, { width: 100 });
        }
      }
      
      doc.moveDown(3);
      
      // Shipping address
      doc.fontSize(14).fillColor('#333');
      doc.text('Ship To:', 50, 150);
      doc.moveDown();
      doc.fontSize(12);
      doc.text(order.customer_name || 'Customer', 50, 180);
      doc.text(order.shipping_address || 'Address not available', 50, 200);
      
      // Order info
      doc.fontSize(11).fillColor('#666');
      doc.text(`Order #: ${order.order_number}`, 50, 250);
      doc.text(`Date: ${new Date(order.created_at).toLocaleDateString()}`, 50, 270);
      
      // Barcode placeholder (in real app, use a barcode library)
      doc.rect(350, 200, 200, 80).stroke();
      doc.fontSize(10).fillColor('#333').text(`ORDER${order.order_number}`, 360, 230, { width: 180, align: 'center' });
      
      doc.end();
      
      stream.on('finish', () => {
        resolve(publicPath);
      });
      
      stream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Generate Thank You Card PDF
 */
async function generateThankYouCardPDF(order, branding) {
  return new Promise((resolve, reject) => {
    try {
      const outputDir = path.join(__dirname, '../../public/uploads/cards');
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      
      const fileName = `card-${order.order_number}.pdf`;
      const filePath = path.join(outputDir, fileName);
      const publicPath = `/uploads/cards/${fileName}`;
      
      const doc = new PDFDocument({ 
        size: [400, 250], 
        margins: { top: 40, bottom: 40, left: 40, right: 40 } 
      });
      const stream = fs.createWriteStream(filePath);
      
      doc.pipe(stream);
      
      // Parse colors
      const colors = branding ? JSON.parse(branding.brand_colors || '{}') : {};
      const primaryColor = colors.primary || '#000000';
      const secondaryColor = colors.secondary || '#ffffff';
      
      // Background
      doc.rect(0, 0, 400, 250).fill(secondaryColor);
      doc.lineWidth(3).strokeColor(primaryColor).stroke();
      
      // Logo if exists
      if (branding && branding.logo_path) {
        const logoFullPath = path.join(__dirname, '../../public', branding.logo_path);
        if (fs.existsSync(logoFullPath)) {
          doc.image(logoFullPath, 150, 30, { width: 100 });
        }
      }
      
      // Thank you message
      doc.moveDown(4);
      doc.fontSize(20).fillColor(primaryColor).font('Helvetica-Bold');
      doc.text('THANK YOU!', { align: 'center' });
      
      doc.moveDown();
      doc.fontSize(12).fillColor('#333').font('Helvetica');
      
      const message = branding?.thank_you_message || 'Thank you for your order!';
      doc.text(message, 40, 130, { 
        width: 320, 
        align: 'center',
        lineGap: 5
      });
      
      // Customer name
      doc.moveDown(2);
      doc.fontSize(11).fillColor('#666');
      doc.text(`With appreciation,`, { align: 'center' });
      doc.text(order.customer_name || 'Valued Customer', { align: 'center' });
      
      // Order number
      doc.fontSize(9).fillColor('#999');
      doc.text(`Order #${order.order_number}`, 40, 220, { width: 320, align: 'center' });
      
      doc.end();
      
      stream.on('finish', () => {
        resolve(publicPath);
      });
      
      stream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = {
  generateInvoicePDF,
  generateLabelPDF,
  generateThankYouCardPDF
};
