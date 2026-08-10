const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || 'sk-demo-key';
    this.openai = new OpenAI({
      apiKey: this.apiKey,
    });
  }

  async interpretCommand(message) {
    try {
      // Check if API key is valid
      if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-demo-key') {
        // Return mock response for demo mode
        return this.getMockInterpretation(message);
      }

      const prompt = `
You are an omnichannel campaign assistant. Analyze the user's request and extract:
1. Platform (google_ads, meta_ads, tiktok_ads, or general)
2. Action type (create_campaign, update_budget, pause_campaign, get_analytics, etc.)
3. Campaign details (name, budget, target_audience, etc.)
4. Confidence level (0-1)

User message: "${message}"

Respond ONLY with a JSON object in this format:
{
  "platform": "platform_name",
  "action_type": "action_name",
  "parameters": {},
  "confidence": 0.95,
  "explanation": "Brief explanation of what you understood"
}

If the message is not related to ad campaigns, set platform to "general" and action_type to "chat".
`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert assistant for managing omnichannel advertising campaigns across Google Ads, Meta Ads, and TikTok Ads.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      const response = completion.choices[0].message.content;
      const parsedResponse = JSON.parse(response);

      return {
        success: true,
        data: parsedResponse
      };
    } catch (error) {
      console.error('OpenAI API Error:', error.message);
      // Fallback to mock interpretation
      return this.getMockInterpretation(message);
    }
  }

  getMockInterpretation(message) {
    // Simple keyword-based interpretation for demo mode
    const lowerMessage = message.toLowerCase();
    let platform = 'general';
    let action_type = 'chat';
    
    if (lowerMessage.includes('google')) {
      platform = 'google_ads';
    } else if (lowerMessage.includes('facebook') || lowerMessage.includes('meta') || lowerMessage.includes('instagram')) {
      platform = 'meta_ads';
    } else if (lowerMessage.includes('tiktok') || lowerMessage.includes('tik tok')) {
      platform = 'tiktok_ads';
    }

    if (lowerMessage.includes('crează') || lowerMessage.includes('creează') || lowerMessage.includes('nou')) {
      action_type = 'create_campaign';
    } else if (lowerMessage.includes('actualizează') || lowerMessage.includes('update') || lowerMessage.includes('buget')) {
      action_type = 'update_budget';
    } else if (lowerMessage.includes('pauză') || lowerMessage.includes('pause') || lowerMessage.includes('oprește')) {
      action_type = 'pause_campaign';
    } else if (lowerMessage.includes('analitic') || lowerMessage.includes('statistic') || lowerMessage.includes('raport')) {
      action_type = 'get_analytics';
    }

    return {
      success: true,
      data: {
        platform,
        action_type,
        parameters: { message },
        confidence: 0.7,
        explanation: 'Interpretare demo (fără API key OpenAI)'
      }
    };
  }

  async generateResponse(commandResult, platformResponse) {
    try {
      const prompt = `
Based on the following command interpretation and execution result, generate a friendly, concise response for the user.

Command Interpretation:
${JSON.stringify(commandResult, null, 2)}

Platform Execution Result:
${JSON.stringify(platformResponse, null, 2)}

Provide a clear, helpful response that explains what was done or what information was retrieved.
`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that provides clear updates about advertising campaign management actions.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 300
      });

      return completion.choices[0].message.content;
    } catch (error) {
      console.error('Error generating response:', error.message);
      return 'Am procesat comanda ta. Verifică dashboard-ul pentru mai multe detalii.';
    }
  }
}

module.exports = new OpenAIService();
