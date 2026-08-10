const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async analyzeBrandTone(content) {
    const prompt = `Analizează următorul conținut și identifică:
1. Tonul brandului (formal, prietenos, profesional, casual, etc.)
2. Stilul de comunicare (direct, descriptiv, persuasiv, informativ, etc.)
3. Subiectele principale abordate
4. Valorile brandului

Conținut:
${content}

Răspunde în format JSON cu următoarea structură:
{
  "tone": "tonul identificat",
  "style": "stilul identificat",
  "mainTopics": ["topic1", "topic2", "topic3"],
  "values": ["valoare1", "valoare2"],
  "description": "descriere detaliată a analizei"
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în analiză de brand și marketing. Răspunzi întotdeauna în format JSON valid.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      });

      const result = response.choices[0].message.content;
      // Încercăm să parsăm JSON-ul
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { error: 'Nu s-a putut parsea răspunsul' };
    } catch (error) {
      console.error('Eroare la analiza tonului brandului:', error.message);
      throw error;
    }
  }

  async generateLLMRecommendations(brandAnalysis) {
    const prompt = `Pe baza analizei de brand de mai jos, recomandă ce LLM-uri să folosească acest brand pentru diferite task-uri:

Analiză Brand:
- Ton: ${brandAnalysis.tone}
- Stil: ${brandAnalysis.style}
- Subiecte: ${JSON.stringify(brandAnalysis.mainTopics)}
- Valori: ${JSON.stringify(brandAnalysis.values)}

Recomandă LLM-uri pentru:
1. Generare de conținut social media
2. Răspunsuri la clienți (customer support)
3. Creare de articole blog
4. Analiză de sentiment
5. Traduceri

Răspunde în format JSON:
{
  "socialMedia": {"model": "nume model", "reason": "motiv"},
  "customerSupport": {"model": "nume model", "reason": "motiv"},
  "blogContent": {"model": "nume model", "reason": "motiv"},
  "sentimentAnalysis": {"model": "nume model", "reason": "motiv"},
  "translations": {"model": "nume model", "reason": "motiv"}
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un consultant AI specializat în recomandări de LLM-uri pentru business. Răspunzi în format JSON valid.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 800
      });

      const result = response.choices[0].message.content;
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { error: 'Nu s-a putut parsea răspunsul' };
    } catch (error) {
      console.error('Eroare la generarea recomandărilor LLM:', error.message);
      throw error;
    }
  }

  async generatePromptRecommendations(brandAnalysis) {
    const prompt = `Generează exemple de prompt-uri pe care acest brand le-ar putea folosi cu AI-ul:

Analiză Brand:
- Ton: ${brandAnalysis.tone}
- Stil: ${brandAnalysis.style}
- Subiecte: ${JSON.stringify(brandAnalysis.mainTopics)}

Generează 5 prompt-uri pentru:
1. Postări social media
2. Răspunsuri email către clienți
3. Articole blog
4. Descrieri produse
5. Scripturi video

Răspunde în format JSON:
{
  "socialMediaPosts": ["prompt1", "prompt2", ...],
  "emailResponses": ["prompt1", "prompt2", ...],
  "blogArticles": ["prompt1", "prompt2", ...],
  "productDescriptions": ["prompt1", "prompt2", ...],
  "videoScripts": ["prompt1", "prompt2", ...]
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în prompt engineering. Generezi prompt-uri eficiente și specifice. Răspunzi în format JSON valid.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 1200
      });

      const result = response.choices[0].message.content;
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { error: 'Nu s-a putut parsea răspunsul' };
    } catch (error) {
      console.error('Eroare la generarea prompt-urilor:', error.message);
      throw error;
    }
  }

  async generateProductionPlan(brandAnalysis, llmRecs, promptRecs) {
    const prompt = `Generează un plan de producție AI complet pentru acest brand:

Analiză Brand:
- Ton: ${brandAnalysis.tone}
- Stil: ${brandAnalysis.style}
- Subiecte: ${JSON.stringify(brandAnalysis.mainTopics)}
- Valori: ${JSON.stringify(brandAnalysis.values)}

Recomandări LLM: ${JSON.stringify(llmRecs)}

Planul trebuie să includă:
1. Obiective pe termen scurt (1 lună)
2. Obiective pe termen mediu (3 luni)
3. Obiective pe termen lung (6 luni)
4. Resurse necesare
5. KPI-uri de măsurat
6. Workflow recomandat

Răspunde în format JSON:
{
  "shortTerm": [{"task": "descriere", "priority": "high/medium/low", "estimatedTime": "X ore/zile"}],
  "mediumTerm": [{"task": "descriere", "priority": "high/medium/low", "estimatedTime": "X săptămâni"}],
  "longTerm": [{"task": "descriere", "priority": "high/medium/low", "estimatedTime": "X luni"}],
  "resources": ["resursa1", "resursa2"],
  "kpis": ["kpi1", "kpi2"],
  "workflow": ["pas1", "pas2", "pas3"]
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un consultant de strategie AI. Generezi planuri detaliate și acționabile. Răspunzi în format JSON valid.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1500
      });

      const result = response.choices[0].message.content;
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { error: 'Nu s-a putut parsea răspunsul' };
    } catch (error) {
      console.error('Eroare la generarea planului de producție:', error.message);
      throw error;
    }
  }

  async fullBrandAnalysis(websiteContent, socialContent, filesData) {
    // Combinăm toate sursele de conținut
    const combinedContent = `
Conținut Website:
${websiteContent}

Conținut Social Media:
${socialContent}

Date din Fișiere:
${filesData}
`.trim();

    // 1. Analiza tonului brandului
    const brandAnalysis = await this.analyzeBrandTone(combinedContent);

    // 2. Recomandări LLM
    const llmRecommendations = await this.generateLLMRecommendations(brandAnalysis);

    // 3. Recomandări Prompt-uri
    const promptRecommendations = await this.generatePromptRecommendations(brandAnalysis);

    // 4. Plan de producție
    const productionPlan = await this.generateProductionPlan(
      brandAnalysis,
      llmRecommendations,
      promptRecommendations
    );

    return {
      brandAnalysis,
      llmRecommendations,
      promptRecommendations,
      productionPlan
    };
  }
}

module.exports = new OpenAIService();
