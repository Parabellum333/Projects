import express from 'express';
import OpenAIService from '../services/openai.js';

const router = express.Router();
const openAIService = new OpenAIService();

/**
 * POST /api/ai/process
 * Procesează conținutul paginii cu AI și generează un prompt optimizat
 */
router.post('/process', async (req, res, next) => {
  try {
    const { content, customInstructions, model } = req.body;
    
    // Validare input
    if (!content) {
      return res.status(400).json({
        error: 'Conținutul este required',
        code: 'MISSING_CONTENT'
      });
    }
    
    if (!content.mainContent && !content.title) {
      return res.status(400).json({
        error: 'Conținutul trebuie să aibă cel puțin titlu sau conținut principal',
        code: 'INVALID_CONTENT'
      });
    }
    
    // Construiește promptul pentru AI
    const systemPrompt = `Ești un asistent expert în extragerea și formatarea conținutului web pentru AI.
Scopul tău este să analizezi conținutul unei pagini web și să-l formatezi ca un prompt optimizat pentru alte modele AI.`;
    
    const userPrompt = buildUserPrompt(content, customInstructions);
    
    // Apelează OpenAI API
    const result = await openAIService.processContent({
      systemPrompt,
      userPrompt,
      model: model || process.env.DEFAULT_MODEL || 'gpt-4o-mini',
      maxTokens: parseInt(process.env.MAX_TOKENS) || 4000,
      temperature: parseFloat(process.env.TEMPERATURE) || 0.7
    });
    
    // Răspuns succes
    res.json({
      success: true,
      data: {
        originalContent: content,
        enhancedPrompt: result.content,
        usage: result.usage,
        model: result.model,
        processedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/extract
 * Extrage doar părțile relevante din conținut folosind AI
 */
router.post('/extract', async (req, res, next) => {
  try {
    const { content, extractionType, customInstructions } = req.body;
    
    if (!content) {
      return res.status(400).json({
        error: 'Conținutul este required',
        code: 'MISSING_CONTENT'
      });
    }
    
    const validExtractionTypes = ['summary', 'key-points', 'entities', 'questions', 'all'];
    const type = extractionType || 'all';
    
    if (!validExtractionTypes.includes(type)) {
      return res.status(400).json({
        error: `Tip de extragere invalid. Opțiuni valide: ${validExtractionTypes.join(', ')}`,
        code: 'INVALID_EXTRACTION_TYPE'
      });
    }
    
    // Construiește promptul pentru extragere
    const extractionPrompts = {
      summary: 'Fă un rezumat concis al acestui conținut (maxim 200 de cuvinte).',
      'key-points': 'Extrage punctele cheie sub formă de listă cu bullet points.',
      entities: 'Identifică și listează entitățile importante: persoane, organizații, locații, date.',
      questions: 'Generează 5-10 întrebări relevante bazate pe acest conținut.',
      all: 'Analizează complet conținutul și extrage: rezumat, puncte cheie, entități importante și întrebări relevante.'
    };
    
    const systemPrompt = `Ești un expert în analiză și extragere de informații din conținut web.
Răspunde într-un format structurat și clar, ușor de citit.`;
    
    const userPrompt = `
${extractionPrompts[type]}

${customInstructions ? `Instrucțiuni suplimentare: ${customInstructions}\n\n` : ''}

CONȚINUT PAGină WEB:
Titlu: ${content.title || 'Necunoscut'}
URL: ${content.url || 'Necunoscut'}

${content.mainContent || ''}
`;
    
    const result = await openAIService.processContent({
      systemPrompt,
      userPrompt,
      model: process.env.DEFAULT_MODEL || 'gpt-4o-mini',
      maxTokens: parseInt(process.env.MAX_TOKENS) || 3000,
      temperature: 0.5 // Temperatură mai mică pentru extrageri mai precise
    });
    
    res.json({
      success: true,
      data: {
        extractionType: type,
        extractedContent: result.content,
        usage: result.usage,
        processedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/ai/models
 * Returnează lista de modele disponibile
 */
router.get('/models', async (req, res, next) => {
  try {
    const models = await openAIService.listModels();
    
    res.json({
      success: true,
      data: {
        models,
        defaultModel: process.env.DEFAULT_MODEL || 'gpt-4o-mini'
      }
    });
  } catch (error) {
    next(error);
  }
});

// Helper function pentru construirea promptului
function buildUserPrompt(content, customInstructions = '') {
  let prompt = `Am următorul conținut de pe o pagină web:\n\n`;
  
  prompt += `**TITLU:** ${content.title || 'Necunoscut'}\n`;
  prompt += `**URL:** ${content.url || 'Necunoscut'}\n`;
  
  if (content.metaDescription) {
    prompt += `**DESCRIERE:** ${content.metaDescription}\n`;
  }
  
  if (content.headers && content.headers.length > 0) {
    prompt += `\n**STRUCTURĂ:**\n`;
    content.headers.forEach(h => {
      const prefix = '#'.repeat(Math.min(h.level, 6));
      prompt += `${prefix} ${h.text}\n`;
    });
  }
  
  prompt += `\n**CONȚINUT PRINCIPAL:**\n`;
  prompt += `${content.mainContent || 'Niciun conținut disponibil'}\n`;
  
  if (content.links && content.links.length > 0) {
    prompt += `\n**LINK-URI IMPORTANTE:**\n`;
    content.links.slice(0, 20).forEach((link, i) => {
      prompt += `${i + 1}. [${link.text}](${link.href})\n`;
    });
  }
  
  if (content.images && content.images.length > 0) {
    prompt += `\n**IMAGINI:**\n`;
    content.images.slice(0, 10).forEach((img, i) => {
      prompt += `${i + 1}. ${img.alt || img.caption || 'Fără descriere'}\n`;
    });
  }
  
  if (customInstructions) {
    prompt += `\n\n**INSTRUCȚIUNI SUPLIMENTARE:**\n${customInstructions}\n`;
  }
  
  prompt += `\n\nFormatează acest conținut ca un prompt optimizat pentru AI, care poate fi folosit pentru a obține răspunsuri relevante bazate pe informațiile din această pagină.`;
  
  return prompt;
}

export default router;
