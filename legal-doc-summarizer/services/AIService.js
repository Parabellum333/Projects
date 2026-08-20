const { OpenAI } = require('openai');

class AIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Generate a summary of legal document in simple language
   * @param {string} text - The extracted text from the document
   * @returns {Promise<object>} - Summary and key clauses
   */
  async generateSummary(text) {
    try {
      // Truncate text if too long (OpenAI has token limits)
      const truncatedText = text.slice(0, 15000);

      const completion = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: `Ești un expert în documente juridice și ai sarcina de a ajuta oamenii să înțeleagă contractele complexe. 
Răspunde întotdeauna în limba română.`
          },
          {
            role: "user",
            content: `Analizează următorul document juridic și furnizează:

1. UN REZUMAT ÎN LIMBAJ SIMPLU (maxim 300 de cuvinte) care să explice scopul documentului și punctele principale
2. O LISTĂ STRUCTURATĂ cu clauzele importante, incluzând:
   - Preț/Valoare (dacă este menționat)
   - Termene și durate
   - Riscuri și obligații
   - Penalități și sancțiuni
   - Clauze de reziliere
   - Orice alte clauze critice

Format de răspuns JSON:
{
  "simple_summary": "rezumatul în limbaj simplu",
  "key_clauses": {
    "price": "detalii despre preț sau valoare",
    "terms": "termene și durate",
    "risks": "riscuri și obligații",
    "penalties": "penalități și sancțiuni",
    "termination": "clauze de reziliere",
    "other": ["alte clauze importante"]
  }
}

Documentul de analizat:
${truncatedText}`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
        max_tokens: 2000
      });

      const response = JSON.parse(completion.choices[0].message.content);
      
      return {
        simpleSummary: response.simple_summary || 'Nu s-a putut genera rezumatul.',
        keyClauses: response.key_clauses || {}
      };
    } catch (error) {
      console.error('Error generating summary with AI:', error);
      throw new Error(`Failed to generate summary: ${error.message}`);
    }
  }

  /**
   * Generate detailed analysis for specific clause
   * @param {string} clauseText - The specific clause text
   * @param {string} clauseType - Type of clause (price, terms, risks, etc.)
   * @returns {Promise<string>} - Detailed explanation
   */
  async explainClause(clauseText, clauseType) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: `Ești un avocat care explică clauze contractuale în termeni simpli. Răspunde în limba română.`
          },
          {
            role: "user",
            content: `Explică următoarea clauză contractuală de tip "${clauseType}" în limbaj simplu, evidențiind implicațiile practice:

${clauseText}

Furnizează o explicație clară de maxim 150 de cuvinte.`
          }
        ],
        temperature: 0.3,
        max_tokens: 300
      });

      return completion.choices[0].message.content;
    } catch (error) {
      console.error('Error explaining clause:', error);
      throw new Error(`Failed to explain clause: ${error.message}`);
    }
  }

  /**
   * Identify potential risks in the document
   * @param {string} text - Document text
   * @returns {Promise<Array>} - List of identified risks
   */
  async identifyRisks(text) {
    try {
      const truncatedText = text.slice(0, 10000);
      
      const completion = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: `Identifică riscurile potențiale într-un document juridic. Răspunde în limba română.`
          },
          {
            role: "user",
            content: `Identifică toate riscurile potențiale și punctele de atenție din următorul document juridic. 
Listează-le în ordine descrescătoare a importanței (maxim 10 riscuri):

${truncatedText}

Răspunde sub formă de listă JSON.`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
        max_tokens: 1000
      });

      const response = JSON.parse(completion.choices[0].message.content);
      return response.risks || [];
    } catch (error) {
      console.error('Error identifying risks:', error);
      return [];
    }
  }
}

module.exports = new AIService();
