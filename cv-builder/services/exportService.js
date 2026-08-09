const PDFDocument = require('pdfkit');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = require('docx');
const fs = require('fs');
const path = require('path');

class ExportService {
  /**
   * Generează un fișier PDF din content
   */
  async generatePDF(content, outputPath) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(outputPath);
      
      doc.pipe(stream);
      
      // Titlu
      doc.fontSize(20).text('CV Optimizat', { align: 'center' });
      doc.moveDown();
      
      // Content - parsează textul linie cu linie
      const lines = content.split('\n');
      let isHeading = false;
      
      lines.forEach(line => {
        // Detectează heading-urile (linii care se termină cu : sau sunt uppercase)
        if (line.trim().endsWith(':') || (line === line.toUpperCase() && line.length < 50)) {
          doc.fontSize(14).text(line, { bold: true });
          doc.moveDown(0.5);
        } else if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
          doc.fontSize(11).text(line, { align: 'left', indent: 20 });
        } else if (line.trim() === '') {
          doc.moveDown(0.5);
        } else {
          doc.fontSize(11).text(line);
        }
      });
      
      doc.end();
      
      stream.on('finish', () => {
        resolve(outputPath);
      });
      
      stream.on('error', (err) => {
        reject(err);
      });
    });
  }

  /**
   * Generează un fișier DOCX din content
   */
  async generateDOCX(content, outputPath) {
    const lines = content.split('\n');
    const children = [];
    
    // Titlu
    children.push(
      new Paragraph({
        text: 'CV Optimizat',
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 }
      })
    );
    
    lines.forEach(line => {
      if (line.trim() === '') {
        children.push(
          new Paragraph({
            text: '',
            spacing: { before: 200 }
          })
        );
      } else if (line.trim().endsWith(':') || (line === line.toUpperCase() && line.length < 50)) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line,
                bold: true,
                size: 28
              })
            ],
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 }
          })
        );
      } else if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line,
                size: 22
              })
            ],
            bullet: { level: 0 },
            spacing: { before: 50 }
          })
        );
      } else {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line,
                size: 22
              })
            ],
            spacing: { before: 50 }
          })
        );
      }
    });
    
    const doc = new Document({
      sections: [{
        properties: {},
        children
      }]
    });
    
    const buffer = await Packer.toBuffer(doc);
    fs.writeFileSync(outputPath, buffer);
    
    return outputPath;
  }

  /**
   * Generează PDF pentru scrisoarea de intenție
   */
  async generateCoverLetterPDF(content, outputPath) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(outputPath);
      
      doc.pipe(stream);
      
      // Titlu
      doc.fontSize(16).text('Scrisoare de Intenție', { align: 'center' });
      doc.moveDown();
      
      // Content
      const paragraphs = content.split('\n\n');
      paragraphs.forEach(para => {
        doc.fontSize(11).text(para.trim());
        doc.moveDown(0.5);
      });
      
      doc.end();
      
      stream.on('finish', () => {
        resolve(outputPath);
      });
      
      stream.on('error', (err) => {
        reject(err);
      });
    });
  }

  /**
   * Generează DOCX pentru scrisoarea de intenție
   */
  async generateCoverLetterDOCX(content, outputPath) {
    const paragraphs = content.split('\n\n');
    const children = [];
    
    // Titlu
    children.push(
      new Paragraph({
        text: 'Scrisoare de Intenție',
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 }
      })
    );
    
    paragraphs.forEach(para => {
      if (para.trim()) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: para.trim(),
                size: 22
              })
            ],
            spacing: { after: 200 }
          })
        );
      }
    });
    
    const doc = new Document({
      sections: [{
        properties: {},
        children
      }]
    });
    
    const buffer = await Packer.toBuffer(doc);
    fs.writeFileSync(outputPath, buffer);
    
    return outputPath;
  }

  /**
   * Șterge fișiere temporare
   */
  cleanupFile(filePath) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

module.exports = new ExportService();
