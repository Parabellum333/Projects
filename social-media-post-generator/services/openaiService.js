const OpenAI = require('openai');
const config = require('../config/config');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey
    });
  }

  /**
   * Generate social media post content for a specific platform
   */
  async generatePostContent(subject, platform) {
    const platformGuidelines = {
      instagram: 'Instagram: Post scurt, vizual, cu emoji-uri. Include call-to-action. Maxim 2200 caractere.',
      facebook: 'Facebook: Post prietenos, conversational. Poate fi mai lung. Include întrebări pentru engagement.',
      linkedin: 'LinkedIn: Ton profesional, focus pe valoare și insights din industrie. Fii concis dar informativ.',
      x: 'X (Twitter): Foarte scurt, maxim 280 caractere. Direct la subiect. Folosește hashtag-uri strategice.',
      tiktok: 'TikTok: Script pentru video scurt, captivant în primele 3 secunde. Include hook și call-to-action.'
    };

    const prompt = `
Generează o postare pentru ${platform} despre: "${subject}"

Ghiduri specifice platformei:
${platformGuidelines[platform.toLowerCase()] || 'Fii creativ și adaptat platformei.'}

Cerințe:
1. Conținut principal atractiv și relevant
2. Ton potrivit pentru platformă
3. Call-to-action clar
4. Include 5-10 hashtag-uri relevante la final (separate prin virgulă)

Format răspuns:
POST: [conținutul postării]
HASHTAGS: [#hashtag1, #hashtag2, ...]
`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în social media marketing care creează conținut engaging pentru diverse platforme.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      const response = completion.choices[0].message.content;
      
      // Parse the response
      const postMatch = response.match(/POST:\s*([\s\S]*?)(?=HASHTAGS:|$)/i);
      const hashtagsMatch = response.match(/HASHTAGS:\s*([^\n]+)/i);

      return {
        content: postMatch ? postMatch[1].trim() : response,
        hashtags: hashtagsMatch ? hashtagsMatch[1].trim() : this.generateHashtags(subject, platform)
      };
    } catch (error) {
      console.error('Error generating post content:', error);
      throw error;
    }
  }

  /**
   * Generate hashtags for a subject and platform
   */
  async generateHashtags(subject, platform) {
    const prompt = `
Generează 10 hashtag-uri relevante și populare pentru o postare despre "${subject}" pe ${platform}.

Cerințe:
- Mix de hashtag-uri populare și de nișă
- Relevante pentru subiect
- Potrivite pentru platforma ${platform}
- Formatează ca listă separată prin virgulă: #hashtag1, #hashtag2, #hashtag3

Răspunde doar cu lista de hashtag-uri, fără explicații.
`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Ești un expert în hashtag-uri pentru social media.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 200
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating hashtags:', error);
      return '#socialmedia #marketing #content';
    }
  }

  /**
   * Generate image using DALL-E
   */
  async generateImage(subject, platform) {
    const imagePrompt = `
Create a professional, eye-catching social media image for ${platform} about: "${subject}"

Requirements:
- High quality, visually appealing
- Suitable for social media
- Modern and engaging design
- Clear focal point
- Professional composition
`;

    try {
      const response = await this.openai.images.generate({
        model: 'dall-e-3',
        prompt: imagePrompt,
        n: 1,
        size: '1024x1024',
        quality: 'standard'
      });

      return {
        imageUrl: response.data[0].url,
        prompt: imagePrompt
      };
    } catch (error) {
      console.error('Error generating image:', error);
      throw error;
    }
  }

  /**
   * Generate complete post package for multiple platforms
   */
  async generateCompletePosts(subject, platforms, generateImages = false) {
    const results = [];

    for (const platform of platforms) {
      try {
        // Generate content and hashtags
        const { content, hashtags } = await this.generatePostContent(subject, platform);
        
        let imageData = { imageUrl: null, imagePrompt: null };
        
        // Generate image if requested
        if (generateImages) {
          try {
            imageData = await this.generateImage(subject, platform);
          } catch (imgError) {
            console.error(`Failed to generate image for ${platform}:`, imgError.message);
          }
        }

        results.push({
          platform,
          content,
          hashtags,
          imageUrl: imageData.imageUrl,
          imagePrompt: imageData.imagePrompt,
          success: true
        });
      } catch (error) {
        results.push({
          platform,
          content: null,
          hashtags: null,
          imageUrl: null,
          imagePrompt: null,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }
}

module.exports = new OpenAIService();
