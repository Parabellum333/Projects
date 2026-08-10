const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async generateAdCopy(productName, targetAudience, platform) {
    const prompt = this._buildPrompt(productName, targetAudience, platform);
    
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert copywriter specializing in creating high-converting ad copy for digital advertising platforms. Generate compelling, diverse ad variations that follow best practices for the specified platform.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 2000
      });

      return this._parseResponse(completion.choices[0].message.content, platform);
    } catch (error) {
      console.error('Error generating ad copy:', error.message);
      throw new Error('Failed to generate ad copy from OpenAI');
    }
  }

  _buildPrompt(productName, targetAudience, platform) {
    let platformGuidelines = '';
    
    if (platform === 'Google Ads') {
      platformGuidelines = `
For Google Ads:
- Headlines: Maximum 30 characters each
- Descriptions: Maximum 90 characters each
- Focus on keywords and search intent
- Include clear call-to-actions
- Generate 15 headlines and 5 descriptions`;
    } else {
      platformGuidelines = `
For Meta (Facebook/Instagram) Ads:
- Headlines: Maximum 40 characters, attention-grabbing
- Descriptions: Can be longer, storytelling approach
- Focus on visual appeal and emotional connection
- Include emojis where appropriate
- Generate 10 headlines and 10 descriptions`;
    }

    return `Generate ad copy for the following campaign:

Product/Service: ${productName}
Target Audience: ${targetAudience}
Platform: ${platform}

${platformGuidelines}

Return the response in the following JSON format ONLY (no additional text):
{
  "headlines": ["headline1", "headline2", ...],
  "descriptions": ["description1", "description2", ...]
}

Make sure each headline and description is unique, compelling, and optimized for conversions.`;
  }

  _parseResponse(content, platform) {
    try {
      // Clean the response - remove markdown code blocks if present
      let cleanContent = content.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const parsed = JSON.parse(cleanContent);
      
      // Validate and limit results
      let headlines = Array.isArray(parsed.headlines) ? parsed.headlines : [];
      let descriptions = Array.isArray(parsed.descriptions) ? parsed.descriptions : [];
      
      // Limit based on platform
      if (platform === 'Google Ads') {
        headlines = headlines.slice(0, 15);
        descriptions = descriptions.slice(0, 5);
      } else {
        headlines = headlines.slice(0, 10);
        descriptions = descriptions.slice(0, 10);
      }
      
      // Ensure we have at least some results
      if (headlines.length === 0) {
        headlines = ['Discover ' + productName, 'Try ' + productName + ' Today'];
      }
      if (descriptions.length === 0) {
        descriptions = ['Transform your experience with ' + productName, 'Join thousands of satisfied customers'];
      }
      
      return { headlines, descriptions };
    } catch (error) {
      console.error('Error parsing OpenAI response:', error.message);
      // Fallback response
      return {
        headlines: [
          `Discover ${productName}`,
          `Try ${productName} Today`,
          `${productName} - Best Choice`,
          `Get ${productName} Now`,
          `${productName} Special Offer`
        ],
        descriptions: [
          `Transform your experience with ${productName}. Join thousands of satisfied customers.`,
          `Don't miss out on ${productName}. Limited time offer available now.`,
          `${productName} delivers results. See why everyone is talking about it.`,
          `Experience the difference with ${productName}. Start your journey today.`,
          `${productName} - The solution you've been waiting for. Act now!`
        ]
      };
    }
  }
}

module.exports = new OpenAIService();
