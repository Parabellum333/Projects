const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    const apiKey = process.env.OPENAI_API_KEY || 'sk-placeholder';
    this.openai = new OpenAI({
      apiKey: apiKey,
    });
  }

  async generateRecommendations(keyword, currentPosition, url) {
    try {
      const prompt = `
        Am un website care se clasează pe poziția ${currentPosition} în Google pentru keyword-ul "${keyword}".
        URL-ul website-ului este: ${url || 'Nedisponibil'}
        
        Te rog să îmi oferi 3 recomandări concrete pentru a îmbunătăți poziția în search results.
        Concentrează-te pe:
        1. Optimizare conținut (SEO on-page)
        2. Link-building (SEO off-page)
        3. Experiența utilizatorului
        
        Formatează răspunsul ca un JSON array cu obiecte care conțin:
        - type: "content" | "links" | "ux"
        - title: titlu scurt
        - description: descriere detaliată
        
        Răspunde doar cu JSON-ul, fără alte explicații.
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'Ești un expert SEO cu experiență în optimizarea website-urilor pentru afaceri locale.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      const content = response.choices[0].message.content.trim();
      
      // Parse JSON from response
      try {
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        return JSON.parse(content);
      } catch (parseError) {
        console.error('Failed to parse OpenAI response:', parseError);
        return this.getDefaultRecommendations(currentPosition);
      }
    } catch (error) {
      console.error('OpenAI API error:', error.message);
      return this.getDefaultRecommendations(currentPosition);
    }
  }

  getDefaultRecommendations(position) {
    const recommendations = [];

    if (position > 10) {
      recommendations.push(
        {
          type: 'content',
          title: 'Optimizează conținutul paginii',
          description: 'Adaugă keyword-ul în titlu, meta description, și în primele 100 de cuvinte din conținut.'
        },
        {
          type: 'links',
          title: 'Construiește link-uri interne',
          description: 'Creează link-uri de la alte pagini relevante ale site-ului către această pagină.'
        },
        {
          type: 'ux',
          title: 'Îmbunătățește viteza de încărcare',
          description: 'Optimizează imaginile și folosește caching pentru a reduce timpul de încărcare.'
        }
      );
    } else if (position > 5) {
      recommendations.push(
        {
          type: 'content',
          title: 'Adaugă conținut suplimentar',
          description: 'Extinde conținutul cu secțiuni FAQ și exemple practice.'
        },
        {
          type: 'links',
          title: 'Obține backlink-uri de calitate',
          description: 'Contactează bloguri locale și oferă-le conținut de valoare în schimbul unui link.'
        },
        {
          type: 'ux',
          title: 'Optimizează pentru mobile',
          description: 'Asigură-te că pagina este complet responsive și ușor de navigat pe mobil.'
        }
      );
    } else {
      recommendations.push(
        {
          type: 'content',
          title: 'Menține calitatea conținutului',
          description: 'Actualizează periodic conținutul pentru a-l menține relevant.'
        },
        {
          type: 'links',
          title: 'Diversifică profilul de link-uri',
          description: 'Continuă să obții link-uri naturale de la surse diverse.'
        },
        {
          type: 'ux',
          title: 'Monitorizează experiența utilizatorului',
          description: 'Folosește Google Analytics pentru a urmări comportamentul utilizatorilor.'
        }
      );
    }

    return recommendations;
  }
}

module.exports = new OpenAIService();
