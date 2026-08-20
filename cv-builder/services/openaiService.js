require('dotenv').config();
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class OpenAIService {
  /**
   * Extrage keyword-uri din job description
   */
  async extractKeywords(jobDescription) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în recrutare. Extrage cele mai importante keyword-uri și skill-uri din descrierea jobului. Returnează doar o listă de cuvinte cheie separate prin virgulă.'
          },
          {
            role: 'user',
            content: jobDescription
          }
        ],
        max_tokens: 500,
        temperature: 0.3
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Eroare la extragerea keyword-urilor:', error);
      throw error;
    }
  }

  /**
   * Optimizează CV-ul cu keyword-urile extrase
   */
  async optimizeCV(cvContent, keywords, jobDescription) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în optimizarea CV-urilor. Rescrie CV-ul astfel încât să includă natural keyword-urile din job description, menținând acuratețea informațiilor. Păstrează formatul clar și profesionist.'
          },
          {
            role: 'user',
            content: `CV Original:\n${cvContent}\n\nJob Description:\n${jobDescription}\n\nKeyword-uri de integrat: ${keywords}\n\nOptimizează CV-ul pentru a se potrivi cu acest job.`
          }
        ],
        max_tokens: 2000,
        temperature: 0.5
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Eroare la optimizarea CV-ului:', error);
      throw error;
    }
  }

  /**
   * Generează scrisoare de intenție personalizată
   */
  async generateCoverLetter(cvContent, jobDescription, companyName, position) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în scrierea scrisorilor de intenție. Creează o scrisoare profesională, personalizată și convingătoare care evidențiază potrivirea candidatului cu jobul.'
          },
          {
            role: 'user',
            content: `CV-ul candidatului:\n${cvContent}\n\nDescrierea jobului:\n${jobDescription}\n\nCompania: ${companyName || 'Necompletat'}\n\nPoziția: ${position || 'Necompletat'}\n\nGenerează o scrisoare de intenție profesională în limba română.`
          }
        ],
        max_tokens: 1500,
        temperature: 0.6
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Eroare la generarea scrisorii de intenție:', error);
      throw error;
    }
  }

  /**
   * Analizează CV-ul și oferă sugestii
   */
  async analyzeCV(cvContent) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un consultant de carieră. Analizează CV-ul și oferă 3-5 sugestii concrete de îmbunătățire.'
          },
          {
            role: 'user',
            content: cvContent
          }
        ],
        max_tokens: 800,
        temperature: 0.4
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Eroare la analiza CV-ului:', error);
      throw error;
    }
  }
}

module.exports = new OpenAIService();
