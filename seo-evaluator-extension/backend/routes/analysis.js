const express = require('express');
const openaiService = require('../services/openaiService');

const router = express.Router();

// Analyze content with AI
router.post('/analyze', async (req, res) => {
  try {
    const { text, keywords } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }
    
    // Perform local analysis first
    const localAnalysis = performLocalAnalysis(text, keywords);
    
    // Get AI analysis if available
    const aiAnalysis = await openaiService.analyzeContent({
      text,
      keywords,
      currentMetrics: localAnalysis.metrics
    });
    
    // Generate meta tags if OpenAI is enabled
    let metaTags = null;
    if (aiAnalysis) {
      metaTags = await openaiService.generateMetaTags({
        text,
        keywords,
        title: req.body.title
      });
    }
    
    res.json({
      ...localAnalysis,
      aiAnalysis: aiAnalysis?.aiAnalysis,
      metaTags,
      aiEnabled: openaiService.enabled
    });
  } catch (error) {
    console.error('Error analyzing content:', error);
    res.status(500).json({ error: 'Failed to analyze content' });
  }
});

// Improve content with AI
router.post('/improve', async (req, res) => {
  try {
    const { text, keywords } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }
    
    const improvements = await openaiService.improveContent({ text, keywords });
    
    if (!improvements) {
      return res.status(503).json({ 
        error: 'AI service not available',
        message: 'OpenAI API is not configured or unavailable'
      });
    }
    
    res.json(improvements);
  } catch (error) {
    console.error('Error improving content:', error);
    res.status(500).json({ error: 'Failed to improve content' });
  }
});

// Generate meta tags
router.post('/meta-tags', async (req, res) => {
  try {
    const { text, keywords, title } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }
    
    const metaTags = await openaiService.generateMetaTags({ text, keywords, title });
    
    if (!metaTags) {
      return res.status(503).json({ 
        error: 'AI service not available',
        message: 'OpenAI API is not configured or unavailable'
      });
    }
    
    res.json(metaTags);
  } catch (error) {
    console.error('Error generating meta tags:', error);
    res.status(500).json({ error: 'Failed to generate meta tags' });
  }
});

// Local analysis function (fallback when AI is not available)
function performLocalAnalysis(text, keywords = '') {
  // Calculate metrics
  const wordCount = text.trim().split(/\s+/).filter(word => word.length > 0).length;
  const charCount = text.length;
  const sentenceCount = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
  const paragraphCount = text.split(/\n\n+/).filter(p => p.trim().length > 0).length;
  
  // Keyword density
  const keywordList = keywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k);
  const textLower = text.toLowerCase();
  const keywordDensity = {};
  
  keywordList.forEach(keyword => {
    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'gi');
    const matches = textLower.match(regex);
    const count = matches ? matches.length : 0;
    keywordDensity[keyword] = {
      count,
      density: wordCount > 0 ? ((count / wordCount) * 100).toFixed(2) : 0
    };
  });
  
  // Readability score (Flesch-Kincaid simplified)
  const syllableCount = countSyllables(text);
  const avgWordsPerSentence = wordCount / Math.max(sentenceCount, 1);
  const avgSyllablesPerWord = syllableCount / Math.max(wordCount, 1);
  const readabilityScore = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
  
  // Generate suggestions
  const suggestions = generateSuggestions({
    wordCount,
    sentenceCount,
    paragraphCount,
    keywordDensity,
    readabilityScore: Math.max(0, Math.min(100, readabilityScore)),
    text
  });
  
  return {
    metrics: {
      wordCount,
      charCount,
      sentenceCount,
      paragraphCount,
      avgWordsPerSentence: avgWordsPerSentence.toFixed(1),
      readabilityScore: Math.max(0, Math.min(100, readabilityScore)).toFixed(1),
      keywordDensity
    },
    suggestions,
    timestamp: new Date().toISOString()
  };
}

function countSyllables(text) {
  const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 0);
  let total = 0;
  
  words.forEach(word => {
    word = word.replace(/[^a-z]/g, '');
    if (word.length === 0) return;
    
    const matches = word.match(/[aeiouy]+/g);
    if (matches) {
      total += matches.length;
      if (word.endsWith('e')) {
        total--;
      }
    } else {
      total++;
    }
  });
  
  return total;
}

function generateSuggestions(metrics) {
  const suggestions = [];
  
  // Word count suggestions
  if (metrics.wordCount < 300) {
    suggestions.push({
      type: 'warning',
      category: 'length',
      message: 'Conținutul este prea scurt. Pentru SEO optim, recomandăm minim 300 de cuvinte.'
    });
  } else if (metrics.wordCount < 1000) {
    suggestions.push({
      type: 'info',
      category: 'length',
      message: 'Lungimea este bună, dar articolele de 1000+ cuvinte tind să se claseze mai bine.'
    });
  } else {
    suggestions.push({
      type: 'success',
      category: 'length',
      message: 'Lungimea conținutului este excelentă pentru SEO!'
    });
  }
  
  // Readability suggestions
  if (metrics.readabilityScore < 60) {
    suggestions.push({
      type: 'warning',
      category: 'readability',
      message: 'Textul este greu de citit. Încercați să folosiți propoziții mai scurte și cuvinte mai simple.'
    });
  } else if (metrics.readabilityScore < 80) {
    suggestions.push({
      type: 'info',
      category: 'readability',
      message: 'Readabilitatea este bună. Continuați așa!'
    });
  } else {
    suggestions.push({
      type: 'success',
      category: 'readability',
      message: 'Excelent! Textul este ușor de citit.'
    });
  }
  
  // Keyword density suggestions
  Object.entries(metrics.keywordDensity).forEach(([keyword, data]) => {
    const density = parseFloat(data.density);
    if (density === 0) {
      suggestions.push({
        type: 'warning',
        category: 'keywords',
        message: `Cuvântul cheie "${keyword}" nu a fost găsit în text.`
      });
    } else if (density < 1) {
      suggestions.push({
        type: 'info',
        category: 'keywords',
        message: `Densitatea pentru "${keyword}" este mică (${data.density}%). Încercați să-l includeți mai natural.`
      });
    } else if (density > 3) {
      suggestions.push({
        type: 'warning',
        category: 'keywords',
        message: `Densitatea pentru "${keyword}" este prea mare (${data.density}%). Evitați keyword stuffing.`
      });
    } else {
      suggestions.push({
        type: 'success',
        category: 'keywords',
        message: `Densitatea pentru "${keyword}" este optimă (${data.density}%).`
      });
    }
  });
  
  // Paragraph suggestions
  if (metrics.paragraphCount < 3) {
    suggestions.push({
      type: 'info',
      category: 'structure',
      message: 'Adăugați mai multe paragrafe pentru a îmbunătăți lizibilitatea.'
    });
  }
  
  // Sentence length suggestions
  if (parseFloat(metrics.avgWordsPerSentence) > 25) {
    suggestions.push({
      type: 'warning',
      category: 'structure',
      message: 'Propozițiile sunt prea lungi. Încercați să le simplificați.'
    });
  }
  
  return suggestions;
}

module.exports = router;
