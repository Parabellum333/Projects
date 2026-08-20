const OpenAI = require('openai');

class AIService {
  constructor(apiKey) {
    this.openai = new OpenAI({ apiKey });
  }

  async generateVideoSummary(captions, videoTitle) {
    try {
      // Combine captions into text
      const transcriptText = captions.map(cap => cap.text).join(' ').substring(0, 15000);

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at summarizing YouTube videos. Generate a concise summary with 5 key points.'
          },
          {
            role: 'user',
            content: `Video Title: ${videoTitle}\n\nTranscript: ${transcriptText}\n\nPlease provide:\n1. A brief summary (2-3 sentences)\n2. Exactly 5 key points from the video\n\nFormat your response as JSON with keys: "summary" and "keyPoints" (array of 5 strings)`
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      const response = completion.choices[0].message.content;
      
      // Try to parse as JSON
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // Fallback to structured text parsing
        return {
          summary: response.split('\n')[0],
          keyPoints: response.split('\n').slice(1, 6)
        };
      }

      return { summary: response, keyPoints: [] };
    } catch (error) {
      console.error('Error generating summary:', error.message);
      throw error;
    }
  }

  async optimizeVideoSEO(videoData) {
    try {
      const { title, description, tags, niche } = videoData;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a YouTube SEO expert. Help optimize video metadata for better discoverability.'
          },
          {
            role: 'user',
            content: `Current Video Data:\n- Title: ${title}\n- Description: ${description?.substring(0, 500)}\n- Tags: ${tags?.join(', ')}\n- Niche: ${niche || 'General'}\n\nPlease provide optimized suggestions as JSON with keys:\n- "optimizedTitle": improved title under 60 characters\n- "optimizedDescription": improved description under 5000 characters\n- "suggestedTags": array of 15 relevant tags\n- "seoScore": number 0-100\n- "recommendations": array of 3-5 specific improvement suggestions`
          }
        ],
        temperature: 0.7,
        max_tokens: 800,
        response_format: { type: 'json_object' }
      });

      const response = completion.choices[0].message.content;
      return JSON.parse(response);
    } catch (error) {
      console.error('Error optimizing SEO:', error.message);
      // Return fallback data
      return {
        optimizedTitle: title,
        optimizedDescription: description,
        suggestedTags: tags || [],
        seoScore: 50,
        recommendations: ['Add more specific keywords', 'Improve thumbnail quality', 'Engage with comments']
      };
    }
  }

  async generateDeArrowTitle(originalTitle, videoDescription) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You help create honest, non-clickbait titles for YouTube videos. Generate a clear, descriptive title that accurately represents the content without sensationalism.'
          },
          {
            role: 'user',
            content: `Original (possibly clickbait) title: ${originalTitle}\nDescription: ${videoDescription?.substring(0, 500)}\n\nGenerate a honest, straightforward title that describes the video content accurately without clickbait tactics.`
          }
        ],
        temperature: 0.5,
        max_tokens: 100
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating DeArrow title:', error.message);
      return originalTitle;
    }
  }

  async analyzeCompetitors(channelData, niche) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a YouTube strategy consultant. Analyze competitor channels and provide actionable insights.'
          },
          {
            role: 'user',
            content: `Channel Stats:\n- Subscribers: ${channelData.subscribers}\n- Average Views: ${channelData.avgViews}\n- Upload Frequency: ${channelData.uploadFrequency}\n- Niche: ${niche}\n\nProvide analysis as JSON with:\n- "strengths": array of 3 strengths\n- "weaknesses": array of 3 weaknesses\n- "opportunities": array of 3 opportunities\n- "recommendedStrategy": string with main recommendation`
          }
        ],
        temperature: 0.7,
        max_tokens: 600,
        response_format: { type: 'json_object' }
      });

      return JSON.parse(completion.choices[0].message.content);
    } catch (error) {
      console.error('Error analyzing competitors:', error.message);
      return {
        strengths: ['Consistent upload schedule'],
        weaknesses: ['Limited engagement'],
        opportunities: ['Expand to new formats'],
        recommendedStrategy: 'Focus on community building'
      };
    }
  }
}

module.exports = AIService;
