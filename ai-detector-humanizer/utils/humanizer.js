const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Umanizează textul folosind OpenAI API
 */
async function humanizeText(text) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Ești un asistent care transformă textul generat de AI într-un text natural, uman. Evită clicșeele, adaugă variație în structura propozițiilor, folosește pronume personale și un ton conversațional. Păstrează sensul original.'
        },
        {
          role: 'user',
          content: `Transformă următorul text într-o versiune mai naturală și umană:\n\n${text}`
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('Error humanizing text:', error.message);
    throw new Error('Failed to humanize text using OpenAI API');
  }
}

module.exports = {
  humanizeText
};
