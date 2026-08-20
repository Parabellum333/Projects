const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async generatePostContent(topic, platform, tone = 'professional', language = 'ro') {
    const platformInstructions = {
      instagram: 'Create an engaging Instagram post with emojis and hashtags. Keep it visual and inspiring.',
      facebook: 'Create a Facebook post that encourages engagement and discussion. Include a call-to-action.',
      linkedin: 'Create a professional LinkedIn post focused on business value and insights. Keep it professional but approachable.',
      tiktok: 'Create a TikTok video script idea with trending hooks and engaging content. Keep it short and catchy.'
    };

    const toneInstructions = {
      professional: 'Maintain a professional and authoritative tone',
      casual: 'Use a friendly and conversational tone',
      enthusiastic: 'Use an energetic and exciting tone',
      informative: 'Use an educational and informative tone'
    };

    const prompt = `Generate a social media post in ${language} language.
    
Topic: ${topic}
Platform: ${platform}
Tone: ${tone}

${platformInstructions[platform] || platformInstructions.instagram}
${toneInstructions[tone] || toneInstructions.professional}

Please provide:
1. Post content (optimized for ${platform})
2. Relevant hashtags (if applicable)
3. Suggested posting time
4. Content ideas for visuals/images`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert social media content creator specializing in creating engaging posts for various platforms.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      return {
        success: true,
        content: completion.choices[0].message.content,
        model: completion.model
      };
    } catch (error) {
      console.error('Error generating content with OpenAI:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async generateMultipleVariations(topic, platform, count = 3) {
    const variations = [];
    
    for (let i = 0; i < count; i++) {
      const result = await this.generatePostContent(topic, platform);
      if (result.success) {
        variations.push(result.content);
      }
    }

    return variations;
  }

  async improvePost(existingContent, platform) {
    const prompt = `Improve this social media post for ${platform}:

${existingContent}

Please enhance it by:
1. Making it more engaging
2. Optimizing for the platform's best practices
3. Adding relevant emojis and hashtags (if appropriate)
4. Improving the call-to-action`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert social media content optimizer.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      return {
        success: true,
        improvedContent: completion.choices[0].message.content
      };
    } catch (error) {
      console.error('Error improving content:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async generateContentIdeas(niche, count = 10) {
    const prompt = `Generate ${count} creative social media content ideas for a niche about: ${niche}

For each idea, provide:
1. Topic/Theme
2. Suggested format (image, video, carousel, story, etc.)
3. Key message
4. Best platform for this content

Present the ideas in a clear, organized format.`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a creative social media strategist.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 1000
      });

      return {
        success: true,
        ideas: completion.choices[0].message.content
      };
    } catch (error) {
      console.error('Error generating content ideas:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new OpenAIService();
