module.exports = (openai) => {
  /**
   * Prompts pentru fiecare stil de rescriere
   */
  const STYLE_PROMPTS = {
    shorter: {
      name: 'Mai Scurt',
      instruction: 'Rescrie textul următor într-o formă mai scurtă și concisă, păstrând mesajul principal. Elimină detaliile redundante și folosește propoziții mai scurte.'
    },
    formal: {
      name: 'Mai Formal',
      instruction: 'Rescrie textul următor într-un stil formal și profesionist. Folosește un limbaj elegant, evită colocvialismele și menține un ton respectuos.'
    },
    persuasive: {
      name: 'Mai Persuasiv',
      instruction: 'Rescrie textul următor într-un stil persuasiv și convingător. Folosește tehnici de persuasiune, accentuează beneficiile și creează un sentiment de urgență sau dorință.'
    }
  };

  /**
   * Generează variante rescrise pentru textul dat
   * @param {string} text - Textul original de rescris
   * @param {string[]} styles - Stilurile dorite
   * @returns {Promise<Array>} - Array de obiecte cu stilul și textul rescris
   */
  async function generateVariants(text, styles) {
    const variants = [];

    // Generează variantele în paralel pentru performanță
    const promises = styles.map(async (style) => {
      try {
        const rewrittenText = await rewriteWithStyle(text, style);
        return {
          style: style,
          text: rewrittenText
        };
      } catch (error) {
        console.error(`Error generating ${style} variant:`, error.message);
        return {
          style: style,
          text: `Eroare la generarea variantei: ${error.message}`,
          error: true
        };
      }
    });

    const results = await Promise.all(promises);
    variants.push(...results);

    return variants;
  }

  /**
   * Rescrie textul cu un stil specific folosind OpenAI
   * @param {string} text - Textul original
   * @param {string} style - Stilul dorit
   * @returns {Promise<string>} - Textul rescris
   */
  async function rewriteWithStyle(text, style) {
    const promptConfig = STYLE_PROMPTS[style] || STYLE_PROMPTS.shorter;

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Ești un asistent expert în rescrierea textelor în română. Răspunde DOAR cu textul rescris, fără explicații suplimentare.'
        },
        {
          role: 'user',
          content: `${promptConfig.instruction}\n\nTextul original:\n"${text}"\n\nText rescris:`
        }
      ],
      max_tokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 500,
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7
    });

    const rewrittenText = completion.choices[0].message.content.trim();
    
    // Curăță răspunsul de eventuale ghilimele sau prefixe
    return cleanResponse(rewrittenText);
  }

  /**
   * Curăță răspunsul de formatare nedorită
   * @param {string} text - Textul de curățat
   * @returns {string} - Textul curățat
   */
  function cleanResponse(text) {
    // Elimină ghilimelele de la început și sfârșit
    text = text.replace(/^["']|["']$/g, '');
    
    // Elimină prefixe comune
    text = text.replace(/^(Iată|Aici este|Rezultatul):?\s*/i, '');
    
    return text.trim();
  }

  return {
    generateVariants,
    rewriteWithStyle,
    STYLE_PROMPTS
  };
};
