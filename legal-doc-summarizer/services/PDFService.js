const pdfjsLib = require('pdfjs-dist');

// Set worker path - use the correct path for the installed version
pdfjsLib.GlobalWorkerOptions.workerSrc = require.resolve('pdfjs-dist/build/pdf.worker.mjs');

class PDFService {
  /**
   * Extract text from a PDF file
   * @param {string} filePath - Path to the PDF file
   * @returns {Promise<string>} - Extracted text content
   */
  static async extractText(filePath) {
    try {
      const data = new Uint8Array(require('fs').readFileSync(filePath));
      const pdf = await pdfjsLib.getDocument({ data }).promise;
      
      let fullText = '';
      
      // Extract text from all pages
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += `--- Page ${i} ---\n${pageText}\n\n`;
      }
      
      return fullText;
    } catch (error) {
      console.error('Error extracting PDF text:', error);
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    }
  }

  /**
   * Get PDF metadata
   * @param {string} filePath - Path to the PDF file
   * @returns {Promise<object>} - PDF metadata
   */
  static async getMetadata(filePath) {
    try {
      const data = new Uint8Array(require('fs').readFileSync(filePath));
      const pdf = await pdfjsLib.getDocument({ data }).promise;
      
      return {
        pageCount: pdf.numPages,
        info: await pdf.getMetadata()
      };
    } catch (error) {
      console.error('Error getting PDF metadata:', error);
      throw new Error(`Failed to get PDF metadata: ${error.message}`);
    }
  }

  /**
   * Validate if file is a valid PDF
   * @param {string} filePath - Path to the PDF file
   * @returns {Promise<boolean>} - True if valid PDF
   */
  static async isValidPDF(filePath) {
    try {
      const data = new Uint8Array(require('fs').readFileSync(filePath));
      const pdf = await pdfjsLib.getDocument({ data }).promise;
      return pdf.numPages > 0;
    } catch (error) {
      return false;
    }
  }
}

module.exports = PDFService;
