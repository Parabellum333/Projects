const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async generatePersonalizedMessage(leadData) {
    const { name, company, position, linkedin_url, twitter_handle, website } = leadData;

    const prompt = `You are a professional sales representative. Generate a personalized outreach message for a potential lead.

Lead Information:
- Name: ${name || 'Unknown'}
- Company: ${company || 'Unknown'}
- Position: ${position || 'Unknown'}
- LinkedIn: ${linkedin_url || 'Not available'}
- Twitter: ${twitter_handle || 'Not available'}
- Website: ${website || 'Not available'}

Requirements:
1. Keep the message concise (max 150 words)
2. Be professional but friendly
3. Mention something specific about their company or role
4. Include a clear call-to-action
5. Don't sound too salesy

Generate a personalized email/message:`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that generates professional sales outreach messages.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      });

      return {
        success: true,
        message: completion.choices[0].message.content.trim(),
      };
    } catch (error) {
      console.error('Error generating message with OpenAI:', error.message);
      return {
        success: false,
        message: null,
        error: error.message,
      };
    }
  }

  async extractContactInfo(text) {
    const prompt = `Extract contact information from the following text and return it as JSON:

Text: ${text}

Return format:
{
  "email": "extracted email or null",
  "phone": "extracted phone or null",
  "name": "extracted name or null",
  "company": "extracted company or null",
  "position": "extracted position or null"
}

Only return valid JSON, no other text.`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that extracts contact information from text.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 150,
      });

      const extractedData = JSON.parse(completion.choices[0].message.content.trim());
      return {
        success: true,
        data: extractedData,
      };
    } catch (error) {
      console.error('Error extracting contact info:', error.message);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }
}

module.exports = new OpenAIService();
