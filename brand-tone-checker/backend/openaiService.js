require('dotenv').config();
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function analyzeBrandTone(text, brandTone) {
  const prompt = `
Ești un expert în analiză de ton de brand. Analizează următorul text în funcție de tonul brandului specificat.

TONUL BRANDULUI:
- Nume: ${brandTone.name}
- Descriere: ${brandTone.description}
- Cuvinte cheie: ${brandTone.keywords}
- Exemple de text care se potrivesc: ${brandTone.examples}

TEXT DE ANALIZAT:
"${text}"

Te rog să analizezi textul și să returnezi un răspuns în format JSON cu următoarea structură:
{
  "score": <număr între 0-100>,
  "feedback": "<descriere detaliată a conformității>",
  "suggestions": [<listă de sugestii concrete pentru îmbunătățire>]
}

Fii constructiv și oferă feedback specific. Returnează DOAR JSON-ul, fără alt text.
`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Ești un asistent specializat în analiza tonului de brand. Returnezi doar JSON valid.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    const response = completion.choices[0].message.content;
    
    // Curățare răspuns pentru a extrage JSON-ul
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Răspuns invalid de la OpenAI');
  } catch (error) {
    console.error('Eroare la analiza cu OpenAI:', error.message);
    throw error;
  }
}

module.exports = { analyzeBrandTone };
