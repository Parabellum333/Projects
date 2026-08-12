const OpenAI = require('openai');
const config = require('../config');

class EmailGenerator {
  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey
    });
  }

  async generateVariants(subject, points, recipient = null) {
    const tones = [
      { name: 'formal', label: 'Formal' },
      { name: 'casual', label: 'Casual' },
      { name: 'persuasive', label: 'Persuasiv' }
    ];

    const variants = [];

    for (const tone of tones) {
      try {
        const content = await this.generateEmailWithTone(subject, points, recipient, tone);
        variants.push({
          tone: tone.name,
          toneLabel: tone.label,
          content: content
        });
      } catch (error) {
        console.error(`Error generating ${tone.name} variant:`, error.message);
        variants.push({
          tone: tone.name,
          toneLabel: tone.label,
          content: `Eroare la generarea variantei ${tone.label}: ${error.message}`,
          error: true
        });
      }
    }

    return variants;
  }

  async generateEmailWithTone(subject, points, recipient, tone) {
    const prompt = this.buildPrompt(subject, points, recipient, tone);

    const completion = await this.openai.chat.completions.create({
      model: config.openai.model,
      messages: [
        {
          role: 'system',
          content: this.getSystemPrompt(tone)
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: config.openai.maxTokens,
      temperature: config.openai.temperature
    });

    return completion.choices[0].message.content.trim();
  }

  buildPrompt(subject, points, recipient, tone) {
    let prompt = `Scrie un email profesional în limba română.\n\n`;
    
    if (recipient) {
      prompt += `Destinatar: ${recipient}\n\n`;
    }
    
    prompt += `Subiect: ${subject}\n\n`;
    prompt += `Puncte cheie de inclus:\n${points}\n\n`;
    prompt += `Tonul dorit: ${tone.label}\n\n`;
    prompt += `Generează doar corpul emailului, fără subiect. Include o formulă de salut adecvată și o încheiere profesională.`;

    return prompt;
  }

  getSystemPrompt(tone) {
    const basePrompt = "Ești un asistent expert în scrierea de emailuri profesionale în limba română.";

    const tonePrompts = {
      formal: `${basePrompt} Scrie emailuri cu ton formal, folosind formule de politețe elaborate, limbaj respectuos și structură clasică de corespondență oficială. Evită prescurtările și folosește formule precum "Stimate domn/doamnă", "Cu stimă", "Vă rugăm".`,
      
      casual: `${basePrompt} Scrie emailuri cu ton prietenos și relaxat, dar totuși profesional. Folosește un limbaj accesibil, formule de salut mai informale precum "Salut", "Bună", și o structură mai flexibilă. Menține profesionalismul dar într-un mod mai apropiat.`,
      
      persuasive: `${basePrompt} Scrie emailuri persuasive care să convingă destinatarul să acționeze. Folosește tehnici de persuasiune etică: evidențiază beneficiile, creează un sentiment de oportunitate, folosește dovezi sociale când e posibil, și include un call-to-action clar. Menține un ton încrezător dar nu agresiv.`
    };

    return tonePrompts[tone.name] || basePrompt;
  }

  validateInput(subject, points) {
    if (!subject || subject.trim().length === 0) {
      throw new Error('Subiectul este obligatoriu');
    }

    if (!points || points.trim().length === 0) {
      throw new Error('Punctele cheie sunt obligatorii');
    }

    if (subject.length > 500) {
      throw new Error('Subiectul este prea lung (maxim 500 caractere)');
    }

    if (points.length > 3000) {
      throw new Error('Punctele cheie sunt prea lungi (maxim 3000 caractere)');
    }

    return true;
  }
}

module.exports = EmailGenerator;
