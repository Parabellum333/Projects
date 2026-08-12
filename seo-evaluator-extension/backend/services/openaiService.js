const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    
    if (this.apiKey && this.apiKey !== 'your_openai_api_key_here') {
      this.openai = new OpenAI({
        apiKey: this.apiKey
      });
      this.enabled = true;
    } else {
      this.openai = null;
      this.enabled = false;
      console.log('OpenAI API not configured. Running in local-only mode.');
    }
  }

  async analyzeContent(contentData) {
    if (!this.enabled) {
      return null;
    }

    const { text, keywords, currentMetrics } = contentData;

    try {
      const prompt = this.buildAnalysisPrompt(text, keywords, currentMetrics);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `Ești un expert SEO cu experiență în optimizarea conținutului pentru motoarele de căutare. 
Analizează conținutul furnizat și oferă sugestii practice și acționabile pentru îmbunătățirea SEO.
Răspunde în limba română.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      });

      const analysis = response.choices[0].message.content;

      return {
        aiAnalysis: analysis,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('OpenAI API error:', error.message);
      return null;
    }
  }

  async generateMetaTags(contentData) {
    if (!this.enabled) {
      return null;
    }

    const { text, keywords, title } = contentData;

    try {
      const prompt = `
Generează meta tag-uri SEO optimizate pentru următorul conținut:

Titlu: ${title || 'N/A'}
Cuvinte cheie țintă: ${keywords || 'N/A'}

Conținut (primele 500 caractere): ${text.substring(0, 500)}

Oferă:
1. Meta Title (maxim 60 caractere)
2. Meta Description (maxim 160 caractere)
3. 3-5 sugestii de cuvinte cheie suplimentare

Format JSON:
{
  "metaTitle": "...",
  "metaDescription": "...",
  "additionalKeywords": ["...", "..."]
}
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert SEO. Răspunde doar cu JSON valid.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.5,
        max_tokens: 300
      });

      const metaTags = JSON.parse(response.choices[0].message.content);
      return metaTags;
    } catch (error) {
      console.error('Error generating meta tags:', error.message);
      return null;
    }
  }

  async improveContent(contentData) {
    if (!this.enabled) {
      return null;
    }

    const { text, keywords } = contentData;

    try {
      const prompt = `
Ameliorează următorul conținut pentru SEO, menținând mesajul original:

Cuvinte cheie de inclus: ${keywords || 'N/A'}

Conținut original:
${text}

Oferă:
1. Versiune îmbunătățită a conținutului
2. Explicarea modificărilor făcute
3. Sugestii de structuri (H2, H3) care lipsesc

Format JSON:
{
  "improvedContent": "...",
  "changes": ["...", "..."],
  "structureSuggestions": ["H2: ...", "H3: ..."]
}
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'Ești un editor de conținut SEO expert. Răspunde în română cu JSON valid.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      });

      const improvements = JSON.parse(response.choices[0].message.content);
      return improvements;
    } catch (error) {
      console.error('Error improving content:', error.message);
      return null;
    }
  }

  buildAnalysisPrompt(text, keywords, metrics) {
    return `
Analizează acest conținut din perspectiva SEO:

METRICI CURENTE:
- Cuvinte: ${metrics?.wordCount || 0}
- Propoziții: ${metrics?.sentenceCount || 0}
- Paragrafe: ${metrics?.paragraphCount || 0}
- Scor readabilitate: ${metrics?.readabilityScore || 0}/100
- Cuvinte cheie țintă: ${keywords || 'Nedefinite'}

CONȚINUT (primele 1000 caractere):
${text.substring(0, 1000)}

Te rog să oferi:
1. 3-5 puncte forte ale conținutului
2. 3-5 recomandări specifice de îmbunătățire
3. Sugestii de cuvinte cheie suplimentare
4. Recomandări de structură (heading-uri, paragrafe)

Fii specific și acționabil în recomandări.
`;
  }
}

module.exports = new OpenAIService();
