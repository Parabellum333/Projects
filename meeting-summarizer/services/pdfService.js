const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFService {
  /**
   * Generate PDF from meeting summary
   * @param {object} meetingData - Meeting data including summary and action items
   * @param {string} outputPath - Path to save the PDF file
   * @returns {Promise<string>} - Path to generated PDF
   */
  async generatePDF(meetingData, outputPath) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ 
          size: 'A4', 
          margins: { top: 50, bottom: 50, left: 50, right: 50 }
        });

        // Load Romanian fonts (using built-in fonts for simplicity)
        // For production, you'd want to load a proper Romanian font
        
        const writeStream = fs.createWriteStream(outputPath);
        doc.pipe(writeStream);

        // Header
        doc.fontSize(24).font('Helvetica-Bold').text('Rezumat Întâlnire', { align: 'center' });
        doc.moveDown(1);

        // Meeting info
        if (meetingData.title) {
          doc.fontSize(16).font('Helvetica-Bold').text(`Titlu: ${meetingData.title}`);
          doc.moveDown(0.5);
        }

        doc.fontSize(12).font('Helvetica').text(`Data: ${new Date().toLocaleDateString('ro-RO')}`);
        doc.moveDown(1);

        // Summary section
        doc.fontSize(16).font('Helvetica-Bold').text('📋 Rezumat în 5 Puncte', { underline: true });
        doc.moveDown(0.5);

        if (meetingData.summary && Array.isArray(meetingData.summary)) {
          meetingData.summary.forEach((point, index) => {
            doc.fontSize(12).font('Helvetica').text(`${index + 1}. ${point}`, { align: 'left' });
            doc.moveDown(0.3);
          });
        } else {
          doc.fontSize(12).font('Helvetica').text('Rezumat indisponibil');
        }

        doc.moveDown(1);

        // Action items section
        doc.fontSize(16).font('Helvetica-Bold').text('✅ Sarcini de Acțiune', { underline: true });
        doc.moveDown(0.5);

        if (meetingData.actionItems && Array.isArray(meetingData.actionItems) && meetingData.actionItems.length > 0) {
          meetingData.actionItems.forEach((item, index) => {
            doc.fontSize(12).font('Helvetica').text(`☐ ${item}`, { align: 'left' });
            doc.moveDown(0.3);
          });
        } else {
          doc.fontSize(12).font('Helvetica').text('Nu există sarcini de acțiune identificate');
        }

        doc.moveDown(2);

        // Footer
        doc.fontSize(10).font('Helvetica-Oblique').text(
          'Generat cu Meeting Summarizer AI',
          { align: 'center' }
        );

        // Finalize PDF
        doc.end();

        writeStream.on('finish', () => {
          resolve(outputPath);
        });

        writeStream.on('error', (error) => {
          reject(error);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Stream PDF directly to response
   * @param {object} res - Express response object
   * @param {object} meetingData - Meeting data
   */
  streamPDF(res, meetingData) {
    const doc = new PDFDocument({ 
      size: 'A4', 
      margins: { top: 50, bottom: 50, left: 50, right: 50 }
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="rezumat-intalnire-${Date.now()}.pdf"`);

    doc.pipe(res);

    // Header
    doc.fontSize(24).font('Helvetica-Bold').text('Rezumat Întâlnire', { align: 'center' });
    doc.moveDown(1);

    // Meeting info
    if (meetingData.title) {
      doc.fontSize(16).font('Helvetica-Bold').text(`Titlu: ${meetingData.title}`);
      doc.moveDown(0.5);
    }

    doc.fontSize(12).font('Helvetica').text(`Data: ${new Date().toLocaleDateString('ro-RO')}`);
    doc.moveDown(1);

    // Summary section
    doc.fontSize(16).font('Helvetica-Bold').text('📋 Rezumat în 5 Puncte', { underline: true });
    doc.moveDown(0.5);

    if (meetingData.summary && Array.isArray(meetingData.summary)) {
      meetingData.summary.forEach((point, index) => {
        doc.fontSize(12).font('Helvetica').text(`${index + 1}. ${point}`, { align: 'left' });
        doc.moveDown(0.3);
      });
    }

    doc.moveDown(1);

    // Action items section
    doc.fontSize(16).font('Helvetica-Bold').text('✅ Sarcini de Acțiune', { underline: true });
    doc.moveDown(0.5);

    if (meetingData.actionItems && Array.isArray(meetingData.actionItems) && meetingData.actionItems.length > 0) {
      meetingData.actionItems.forEach((item, index) => {
        doc.fontSize(12).font('Helvetica').text(`☐ ${item}`, { align: 'left' });
        doc.moveDown(0.3);
      });
    }

    doc.moveDown(2);

    // Footer
    doc.fontSize(10).font('Helvetica-Oblique').text(
      'Generat cu Meeting Summarizer AI',
      { align: 'center' }
    );

    doc.end();
  }
}

module.exports = new PDFService();
