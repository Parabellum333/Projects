const pdfParse = require('pdf-parse');

class PDFService {
  /**
   * Extrage textul dintr-un fișier PDF
   */
  async extractTextFromPDF(buffer) {
    try {
      const data = await pdfParse(buffer);
      return data.text;
    } catch (error) {
      console.error('Eroare la extragerea textului din PDF:', error);
      throw new Error('Nu s-a putut procesa fișierul PDF');
    }
  }
}

module.exports = new PDFService();
