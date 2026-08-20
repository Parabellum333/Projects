require('dotenv').config();
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class AIService {
  // Generate optimized hashtags using AI
  async generateHashtags(content, niche, targetAudience) {
    try {
      const prompt = `Generate 30 optimized Instagram hashtags for the following content:
      
Content: ${content}
Niche: ${niche}
Target Audience: ${targetAudience}

Provide hashtags in these categories:
- 10 high-volume hashtags (1M+ posts)
- 10 medium-volume hashtags (100K-1M posts)
- 10 low-volume niche hashtags (<100K posts)

Format as a comma-separated list grouped by category.`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are an expert Instagram growth strategist specializing in hashtag optimization.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 500,
        temperature: 0.7
      });

      return this.parseHashtags(completion.choices[0].message.content);
    } catch (error) {
      console.error('Error generating hashtags:', error.message);
      throw error;
    }
  }

  // Parse hashtags from AI response
  parseHashtags(aiResponse) {
    const hashtagRegex = /#[\wÀ-ÿ]+/g;
    const matches = aiResponse.match(hashtagRegex) || [];
    
    return {
      all: [...new Set(matches)], // Remove duplicates
      raw: aiResponse
    };
  }

  // Generate personalized DM templates
  async generateDMTemplate(context, recipientType, goal) {
    try {
      const prompt = `Create a personalized Instagram DM template for:
      
Context: ${context}
Recipient Type: ${recipientType}
Goal: ${goal}

Requirements:
- Keep it under 280 characters
- Use emojis appropriately
- Include a clear call-to-action
- Sound natural and conversational
- Avoid spammy language

Provide 3 variations.`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are an expert social media copywriter specializing in engaging Instagram DMs.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 400,
        temperature: 0.8
      });

      return this.parseTemplates(completion.choices[0].message.content);
    } catch (error) {
      console.error('Error generating DM template:', error.message);
      throw error;
    }
  }

  // Parse DM templates from AI response
  parseTemplates(aiResponse) {
    const variations = aiResponse.split(/\n\n|\d+\./).filter(t => t.trim().length > 0);
    return variations.slice(0, 3).map(t => t.trim());
  }

  // Generate story template ideas
  async generateStoryTemplate(theme, brandColors, contentType) {
    try {
      const prompt = `Design an Instagram Story template with:
      
Theme: ${theme}
Brand Colors: ${brandColors}
Content Type: ${contentType}

Provide:
1. Background color/image suggestion
2. Text placement (x, y coordinates as percentages)
3. Font recommendations
4. Sticker suggestions
5. Animation ideas

Format as JSON.`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a creative designer specializing in Instagram Story templates.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 600,
        temperature: 0.7
      });

      return JSON.parse(this.extractJSON(completion.choices[0].message.content));
    } catch (error) {
      console.error('Error generating story template:', error.message);
      return this.getDefaultStoryTemplate(theme);
    }
  }

  // Default story template if AI fails
  getDefaultStoryTemplate(theme) {
    return {
      backgroundColor: '#000000',
      textPosition: { x: 50, y: 50 },
      fontFamily: 'Arial',
      fontSize: 24,
      textColor: '#FFFFFF',
      stickers: ['location', 'hashtag', 'mention'],
      animations: ['fade-in']
    };
  }

  // Generate caption with AI
  async generateCaption(imageDescription, tone, includeHashtags = false, hashtagCount = 10) {
    try {
      const prompt = `Write an engaging Instagram caption for:
      
Image Description: ${imageDescription}
Tone: ${tone}
${includeHashtags ? `Include ${hashtagCount} relevant hashtags` : ''}

Requirements:
- Start with a hook
- Keep it concise but engaging
- Include emojis
- Add line breaks for readability
${includeHashtags ? '- Place hashtags at the end' : ''}`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are an expert Instagram content creator.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 300,
        temperature: 0.8
      });

      return completion.choices[0].message.content;
    } catch (error) {
      console.error('Error generating caption:', error.message);
      throw error;
    }
  }

  // Analyze comment sentiment
  async analyzeCommentSentiment(commentText) {
    try {
      const prompt = `Analyze the sentiment of this Instagram comment:
      
"${commentText}"

Rate sentiment as: positive, neutral, or negative
Also identify if it's: spam, genuine engagement, question, complaint, or compliment

Return as JSON: { sentiment, type, confidence }`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a sentiment analysis expert.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 100,
        temperature: 0.3
      });

      return JSON.parse(this.extractJSON(completion.choices[0].message.content));
    } catch (error) {
      console.error('Error analyzing sentiment:', error.message);
      return { sentiment: 'neutral', type: 'unknown', confidence: 0 };
    }
  }

  // Generate auto-reply for comments
  async generateCommentReply(commentText, postContext, brandVoice) {
    try {
      const prompt = `Generate a reply to this Instagram comment:
      
Comment: "${commentText}"
Post Context: ${postContext}
Brand Voice: ${brandVoice}

Requirements:
- Keep it under 150 characters
- Be friendly and engaging
- Match the brand voice
- Include emoji if appropriate`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a community manager crafting Instagram comment replies.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 100,
        temperature: 0.7
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating reply:', error.message);
      return 'Thanks for your comment! 🙌';
    }
  }

  // Generate analytics insights
  async generateInsights(metricsData, period) {
    try {
      const prompt = `Analyze these Instagram metrics and provide actionable insights:
      
Period: ${period}
Metrics: ${JSON.stringify(metricsData)}

Provide:
1. Key highlights (what went well)
2. Areas for improvement
3. Specific recommendations for next period
4. Predicted trends

Format as structured JSON.`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a data analyst specializing in social media analytics.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 800,
        temperature: 0.5
      });

      return JSON.parse(this.extractJSON(completion.choices[0].message.content));
    } catch (error) {
      console.error('Error generating insights:', error.message);
      throw error;
    }
  }

  // Extract JSON from AI response
  extractJSON(text) {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? jsonMatch[0] : '{}';
  }

  // Generate Reels script/suggestions
  async generateReelsScript(topic, duration, style) {
    try {
      const prompt = `Create a script for an Instagram Reel:
      
Topic: ${topic}
Duration: ${duration} seconds
Style: ${style}

Include:
1. Hook (first 3 seconds)
2. Main content breakdown
3. Call-to-action
4. Suggested trending audio
5. Text overlay suggestions

Format as JSON.`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a viral content creator specializing in Instagram Reels.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 600,
        temperature: 0.8
      });

      return JSON.parse(this.extractJSON(completion.choices[0].message.content));
    } catch (error) {
      console.error('Error generating Reels script:', error.message);
      throw error;
    }
  }

  // Optimize posting time
  async suggestOptimalPostingTime(audienceData, historicalPerformance) {
    try {
      const prompt = `Suggest optimal Instagram posting times based on:
      
Audience Timezone Data: ${JSON.stringify(audienceData)}
Historical Performance: ${JSON.stringify(historicalPerformance)}

Provide top 5 time slots with reasoning.
Format as JSON array: [{ day, time, score, reason }]`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a social media scheduling optimizer.' },
          { role: 'user', content: prompt }
        ],
        model: 'gpt-4-turbo-preview',
        max_tokens: 500,
        temperature: 0.5
      });

      return JSON.parse(this.extractJSON(completion.choices[0].message.content));
    } catch (error) {
      console.error('Error suggesting posting times:', error.message);
      return [];
    }
  }
}

module.exports = new AIService();
