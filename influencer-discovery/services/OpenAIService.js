const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async generateOutreachMessage(influencer, campaignDetails) {
    const prompt = `Generate a personalized outreach message for an influencer collaboration.

Influencer Details:
- Name: ${influencer.display_name || influencer.username}
- Platform: ${influencer.platform}
- Followers: ${influencer.followers?.toLocaleString()}
- Niche: ${influencer.niche || 'Not specified'}
- Country: ${influencer.country || 'Not specified'}
- Profile URL: ${influencer.profile_url}

Campaign Details:
${campaignDetails || 'We are looking for influencers to collaborate with on an exciting new project.'}

Requirements:
1. Keep it friendly and professional
2. Personalize it based on their content/niche
3. Include a clear call-to-action
4. Keep it under 200 words
5. Don't mention specific follower counts
6. Make it sound genuine, not templated

Generate the outreach message:`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a professional marketing specialist who writes personalized, engaging outreach messages for influencer collaborations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 300
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('OpenAI API Error:', error.message);
      
      // Fallback template if OpenAI fails
      return this.generateFallbackMessage(influencer, campaignDetails);
    }
  }

  generateFallbackMessage(influencer, campaignDetails) {
    const name = influencer.display_name || influencer.username;
    const niche = influencer.niche || 'content creator';
    
    return `Hi ${name},

I hope this message finds you well! I've been following your ${niche} content and really appreciate the value you bring to your audience.

We're reaching out because we believe there's a great opportunity for collaboration between you and our brand. Your authentic approach and engaged community align perfectly with what we're looking for.

Would you be open to discussing a potential partnership? We'd love to hear your thoughts and explore how we can work together.

Looking forward to hearing from you!

Best regards,
Marketing Team`;
  }

  async calculateFitScore(influencer, campaignCriteria) {
    const prompt = `Calculate a fit score (0-100) for this influencer based on the campaign criteria.

Influencer Details:
- Platform: ${influencer.platform}
- Followers: ${influencer.followers || 0}
- Niche: ${influencer.niche || 'Not specified'}
- Country: ${influencer.country || 'Not specified'}
- Engagement Rate: ${influencer.engagement_rate || 'Not specified'}%
- Average Views: ${influencer.avg_views?.toLocaleString() || 'Not specified'}

Campaign Criteria:
${campaignCriteria || 'Looking for influencers with good engagement in any niche.'}

Return ONLY a JSON object with this structure:
{
  "score": <number 0-100>,
  "breakdown": {
    "niche_match": <number 0-100>,
    "audience_size": <number 0-100>,
    "engagement": <number 0-100>,
    "location": <number 0-100>
  },
  "reasoning": "<brief explanation>"
}`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are an AI that analyzes influencer-campaign fit and provides numerical scores with reasoning.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 200
      });

      const response = completion.choices[0].message.content.trim();
      
      // Try to parse JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      throw new Error('Invalid JSON response from OpenAI');
    } catch (error) {
      console.error('Fit Score Calculation Error:', error.message);
      
      // Fallback scoring
      return this.calculateFallbackFitScore(influencer, campaignCriteria);
    }
  }

  calculateFallbackFitScore(influencer, campaignCriteria) {
    let score = 50; // Base score
    const breakdown = {
      niche_match: 50,
      audience_size: 50,
      engagement: 50,
      location: 50
    };

    // Adjust based on followers
    if (influencer.followers > 100000) {
      breakdown.audience_size = 80;
      score += 15;
    } else if (influencer.followers > 10000) {
      breakdown.audience_size = 60;
      score += 5;
    }

    // Adjust based on engagement rate
    const engagementRate = parseFloat(influencer.engagement_rate) || 0;
    if (engagementRate > 5) {
      breakdown.engagement = 90;
      score += 20;
    } else if (engagementRate > 2) {
      breakdown.engagement = 70;
      score += 10;
    }

    // Cap at 100
    score = Math.min(score, 100);

    return {
      score,
      breakdown,
      reasoning: 'Score calculated based on follower count and engagement metrics.'
    };
  }
}

module.exports = OpenAIService;
