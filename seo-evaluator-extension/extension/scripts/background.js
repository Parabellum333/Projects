// Background service worker for SEO Evaluator Extension

const API_BASE_URL = 'http://localhost:3001/api';

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeContent') {
    analyzeContent(request.data)
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'saveEvaluation') {
    saveEvaluation(request.data)
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'getHistory') {
    getHistory()
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function analyzeContent(contentData) {
  try {
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(contentData)
    });
    
    if (!response.ok) {
      throw new Error('Analysis failed');
    }
    
    return await response.json();
  } catch (error) {
    // Fallback to local analysis if backend is unavailable
    return performLocalAnalysis(contentData);
  }
}

function performLocalAnalysis(data) {
  const { text, keywords = '' } = data;
  
  // Calculate metrics locally
  const wordCount = text.trim().split(/\s+/).filter(word => word.length > 0).length;
  const charCount = text.length;
  const sentenceCount = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
  const paragraphCount = text.split(/\n\n+/).filter(p => p.trim().length > 0).length;
  
  // Keyword density
  const keywordList = keywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k);
  const textLower = text.toLowerCase();
  const keywordDensity = {};
  
  keywordList.forEach(keyword => {
    const regex = new RegExp(`\\b${escapeRegex(keyword)}\\b`, 'gi');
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
    readabilityScore,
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

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countSyllables(text) {
  const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 0);
  let total = 0;
  
  words.forEach(word => {
    // Remove non-alphabetic characters
    word = word.replace(/[^a-z]/g, '');
    if (word.length === 0) return;
    
    // Count vowel groups
    const matches = word.match(/[aeiouy]+/g);
    if (matches) {
      total += matches.length;
      // Adjust for silent e
      if (word.endsWith('e')) {
        total--;
      }
    } else {
      total++; // At least one syllable per word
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

async function saveEvaluation(data) {
  try {
    const response = await fetch(`${API_BASE_URL}/evaluations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      throw new Error('Failed to save evaluation');
    }
    
    return await response.json();
  } catch (error) {
    // Save locally if backend unavailable
    const evaluations = await getStoredEvaluations();
    evaluations.push({ ...data, id: Date.now(), saved: 'local' });
    await chrome.storage.local.set({ evaluations });
    return { id: Date.now(), saved: 'local' };
  }
}

async function getHistory() {
  try {
    const response = await fetch(`${API_BASE_URL}/evaluations`);
    if (!response.ok) {
      throw new Error('Failed to fetch history');
    }
    return await response.json();
  } catch (error) {
    return await getStoredEvaluations();
  }
}

async function getStoredEvaluations() {
  const result = await chrome.storage.local.get(['evaluations']);
  return result.evaluations || [];
}

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  } catch (error) {
    console.error('Failed to open side panel:', error);
  }
});
