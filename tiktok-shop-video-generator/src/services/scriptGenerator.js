const OpenAI = require('openai');

class ScriptGenerator {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async generateScript(productData) {
    const prompt = `Creează un script scurt și captivant pentru un videoclip TikTok Shop de maxim 30 de secunde pentru următorul produs:

Nume Produs: ${productData.name}
Preț: ${productData.price}
Descriere: ${productData.description}

Cerințe:
- Hook puternic în primele 3 secunde
- Ton entuziast și natural
- Call-to-action clar la final
- Maxim 80-100 cuvinte
- Include emoji-uri relevante
- Formatează ca JSON cu câmpurile: hook, body, cta

Exemplu de format:
{
  "hook": "Text hook...",
  "body": "Text corp...",
  "cta": "Text call-to-action..."
}`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în creare de conținut pentru TikTok Shop. Creezi scripturi scurte, atractive și care convertesc.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      const scriptText = completion.choices[0].message.content;
      
      // Încearcă să parseze JSON-ul
      try {
        const jsonMatch = scriptText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        console.log('Nu s-a putut parsea JSON, se returnează text brut');
      }

      // Returnează structurat chiar dacă nu e JSON valid
      return {
        hook: scriptText.substring(0, 100),
        body: scriptText.substring(100, 400),
        cta: scriptText.substring(400)
      };
    } catch (error) {
      console.error('Eroare la generarea scriptului:', error.message);
      
      // Script fallback
      return {
        hook: `🔥 Ofertă incredibilă!`,
        body: `${productData.name} este acum disponibil la prețul de ${productData.price}. ${productData.description.substring(0, 100)}`,
        cta: 'Comandă acum de pe TikTok Shop! 🛒'
      };
    }
  }

  formatScriptForTTS(script) {
    return `${script.hook} ${script.body} ${script.cta}`;
  }
}

module.exports = new ScriptGenerator();
