// AI Clichés and common patterns detection
const aiCliches = [
  'în concluzie',
  'este important de menționat',
  'trebuie să subliniem',
  'în era digitală',
  'revoluția tehnologică',
  'din ce în ce mai mult',
  'un rol crucial',
  'o importanță deosebită',
  'pe de o parte',
  'pe de altă parte',
  'în primul rând',
  'în al doilea rând',
  'mai mult decât atât',
  'în plus',
  'de asemenea',
  'așadar',
  'prin urmare',
  'în final',
  'pentru a concluziona',
  'delve',
  'landscape',
  'testament',
  'crucial',
  'pivotal',
  'paramount',
  'ever-evolving',
  'game-changer',
  'revolutionize',
  'transformative',
  'leverage',
  'utilize',
  'facilitate',
  'streamline',
  'enhance',
  'optimize'
];

// Common AI repetition patterns
const repetitionPatterns = [
  /(\w+)\s+\1/gi, // Immediate word repetition
  /(\w+\s+\w+)\s+\1/gi, // Phrase repetition
];

/**
 * Detectează clicșee AI în text
 */
function detectCliches(text) {
  const found = [];
  const lowerText = text.toLowerCase();
  
  aiCliches.forEach(cliche => {
    if (lowerText.includes(cliche.toLowerCase())) {
      found.push(cliche);
    }
  });
  
  return found;
}

/**
 * Detectează repetiții în text
 */
function detectRepetitions(text) {
  const found = [];
  
  repetitionPatterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      found.push(...matches);
    }
  });
  
  // Remove duplicates
  return [...new Set(found)];
}

/**
 * Calculează scorul AI pe baza regulilor
 */
function calculateAIScore(text) {
  const cliches = detectCliches(text);
  const repetitions = detectRepetitions(text);
  
  // Score calculation based on findings
  const clicheScore = Math.min(cliches.length * 5, 40);
  const repetitionScore = Math.min(repetitions.length * 8, 30);
  
  // Additional factors
  let additionalScore = 0;
  
  // Check for very uniform sentence length (AI characteristic)
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length > 3) {
    const lengths = sentences.map(s => s.trim().length);
    const avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const variance = lengths.reduce((sum, len) => sum + Math.pow(len - avgLength, 2), 0) / lengths.length;
    const stdDev = Math.sqrt(variance);
    
    // Low variance indicates AI-generated uniform sentences
    if (stdDev < 15 && avgLength > 20) {
      additionalScore += 15;
    }
  }
  
  // Check for lack of personal pronouns (AI often avoids them)
  const personalPronouns = (text.match(/\b(eu|tu|el|ea|noi|voi|ei|ele|meu|tău|său)\b/gi) || []).length;
  if (personalPronouns < text.length / 200) {
    additionalScore += 15;
  }
  
  const totalScore = Math.min(clicheScore + repetitionScore + additionalScore, 100);
  
  return {
    score: Math.round(totalScore),
    cliches,
    repetitions,
    details: {
      clicheScore: Math.round(clicheScore),
      repetitionScore: Math.round(repetitionScore),
      additionalScore: Math.round(additionalScore)
    }
  };
}

module.exports = {
  detectCliches,
  detectRepetitions,
  calculateAIScore,
  aiCliches
};
