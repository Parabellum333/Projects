require('dotenv').config();
const OpenAI = require('openai');
const axios = require('axios');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class AIService {
  // 1. Campaign Performance Auditor
  static async auditCampaignPerformance(campaignData, platform) {
    const prompt = `
      Analyze this ${platform} campaign performance and provide a comprehensive audit:
      
      Campaign Data: ${JSON.stringify(campaignData, null, 2)}
      
      Please provide:
      1. Executive Summary
      2. Key Performance Metrics Analysis
      3. Strengths
      4. Weaknesses
      5. Opportunities for Improvement
      6. Specific Recommendations
      7. Budget Optimization Suggestions
      8. Targeting Improvements
      9. Creative Performance Analysis
      10. ROI Assessment
      
      Format the response as JSON with these keys:
      - executiveSummary
      - metricsAnalysis
      - strengths (array)
      - weaknesses (array)
      - opportunities (array)
      - recommendations (array)
      - budgetOptimization
      - targetingImprovements
      - creativeAnalysis
      - roiAssessment
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are an expert digital marketing auditor specializing in Google Ads, Meta Ads, and TikTok advertising.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7
      });

      const analysis = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: analysis };
    } catch (error) {
      console.error('Audit error:', error);
      return { success: false, error: error.message };
    }
  }

  static async generatePDFReport(auditData, campaignName, outputPath) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(outputPath);
      
      doc.pipe(stream);
      
      // Title
      doc.fontSize(24).text('Campaign Performance Audit Report', { align: 'center' });
      doc.moveDown();
      doc.fontSize(16).text(`Campaign: ${campaignName}`, { align: 'center' });
      doc.fontSize(12).text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
      doc.moveDown(2);
      
      // Executive Summary
      doc.fontSize(16).text('Executive Summary', { underline: true });
      doc.moveDown();
      doc.fontSize(11).text(auditData.executiveSummary || 'No summary available');
      doc.moveDown(2);
      
      // Key Metrics
      doc.fontSize(16).text('Key Performance Metrics', { underline: true });
      doc.moveDown();
      if (auditData.metricsAnalysis) {
        doc.fontSize(11).text(auditData.metricsAnalysis);
      }
      doc.moveDown(2);
      
      // Strengths
      doc.fontSize(16).text('Strengths', { underline: true });
      doc.moveDown();
      if (auditData.strengths && Array.isArray(auditData.strengths)) {
        auditData.strengths.forEach((strength, i) => {
          doc.fontSize(11).text(`• ${strength}`);
        });
      }
      doc.moveDown(2);
      
      // Weaknesses
      doc.fontSize(16).text('Weaknesses', { underline: true });
      doc.moveDown();
      if (auditData.weaknesses && Array.isArray(auditData.weaknesses)) {
        auditData.weaknesses.forEach((weakness, i) => {
          doc.fontSize(11).text(`• ${weakness}`);
        });
      }
      doc.moveDown(2);
      
      // Recommendations
      doc.fontSize(16).text('Recommendations', { underline: true });
      doc.moveDown();
      if (auditData.recommendations && Array.isArray(auditData.recommendations)) {
        auditData.recommendations.forEach((rec, i) => {
          doc.fontSize(11).text(`${i + 1}. ${rec}`);
        });
      }
      
      doc.end();
      
      stream.on('finish', () => resolve(outputPath));
      stream.on('error', reject);
    });
  }

  // 2. Omnichannel AI Agent
  static async processAgentCommand(command, context = {}) {
    const prompt = `
      You are an omnichannel marketing AI agent that can execute campaigns across Google Ads, Meta Ads, and TikTok.
      
      User Command: ${command}
      Context: ${JSON.stringify(context, null, 2)}
      
      Available Actions:
      - create_campaign: Create a new advertising campaign
      - update_budget: Adjust campaign budgets
      - pause_campaign: Pause active campaigns
      - activate_campaign: Activate paused campaigns
      - create_ad_variant: Generate new ad variations
      - analyze_performance: Get performance insights
      - optimize_targeting: Improve audience targeting
      
      Respond with a JSON object containing:
      {
        "action": "action_name",
        "parameters": {},
        "platform": "google|meta|tiktok",
        "confidence": 0.0-1.0,
        "explanation": "Why this action was chosen"
      }
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are an autonomous marketing agent with expertise in multi-platform advertising.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.5
      });

      const action = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: action };
    } catch (error) {
      console.error('Agent command error:', error);
      return { success: false, error: error.message };
    }
  }

  // 3. Brand Voice Guardian
  static async checkBrandVoice(text, brandGuidelines) {
    const prompt = `
      Check if the following text aligns with the brand voice guidelines.
      
      Text to check: "${text}"
      
      Brand Guidelines:
      ${JSON.stringify(brandGuidelines, null, 2)}
      
      Evaluate on:
      1. Tone consistency
      2. Language style
      3. Messaging alignment
      4. Brand values reflection
      5. Target audience appropriateness
      
      Return JSON with:
      {
        "isCompliant": boolean,
        "score": 0-100,
        "issues": [],
        "suggestions": [],
        "toneAnalysis": {}
      }
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a brand voice expert ensuring content consistency across all marketing materials.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3
      });

      const analysis = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: analysis };
    } catch (error) {
      console.error('Brand voice check error:', error);
      return { success: false, error: error.message };
    }
  }

  // 4. AI-Slop Detector & Humanizer
  static async detectAndHumanize(text) {
    const detectionPrompt = `
      Analyze this text and detect if it appears to be AI-generated.
      
      Text: "${text}"
      
      Look for:
      - Generic phrases
      - Lack of personal voice
      - Overly formal or robotic tone
      - Repetitive structures
      - Lack of specific details
      
      Return JSON:
      {
        "isAiGenerated": boolean,
        "confidence": 0-1,
        "aiIndicators": [],
        "humanizationSuggestions": []
      }
    `;

    try {
      const detection = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are an expert at detecting AI-generated content and humanizing it.' },
          { role: 'user', content: detectionPrompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3
      });

      const detectionResult = JSON.parse(detection.choices[0].message.content);

      if (detectionResult.isAiGenerated) {
        const humanizePrompt = `
          Rewrite this text to make it sound more human and natural.
          
          Original text: "${text}"
          
          Make it:
          - More conversational
          - Include personal touches
          - Vary sentence structure
          - Add emotion and personality
          - Use specific examples
          - Avoid generic AI phrases
          
          Return only the rewritten text.
        `;

        const humanized = await openai.chat.completions.create({
          model: 'gpt-4-turbo-preview',
          messages: [
            { role: 'system', content: 'You are a skilled copywriter who makes content sound authentically human.' },
            { role: 'user', content: humanizePrompt }
          ],
          temperature: 0.8
        });

        detectionResult.humanizedText = humanized.choices[0].message.content;
      }

      return { success: true, data: detectionResult };
    } catch (error) {
      console.error('AI detection error:', error);
      return { success: false, error: error.message };
    }
  }

  // 5. Influencer Discovery & Outreach
  static async discoverInfluencers(niche, platform, criteria) {
    const prompt = `
      Find potential influencers for a marketing campaign.
      
      Niche: ${niche}
      Platform: ${platform}
      Criteria: ${JSON.stringify(criteria, null, 2)}
      
      Generate 10 influencer profiles with:
      - Username
      - Full name (estimated)
      - Followers count range
      - Engagement rate
      - Content style
      - Contact information (estimated pattern)
      
      Return JSON array of influencer objects.
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are an influencer marketing specialist who identifies perfect brand ambassadors.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7
      });

      const result = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: result.influencers || result };
    } catch (error) {
      console.error('Influencer discovery error:', error);
      return { success: false, error: error.message };
    }
  }

  static async generateOutreachMessage(influencerData, brandInfo, campaignDetails) {
    const prompt = `
      Write a personalized outreach message for an influencer collaboration.
      
      Influencer: ${JSON.stringify(influencerData, null, 2)}
      Brand: ${JSON.stringify(brandInfo, null, 2)}
      Campaign: ${JSON.stringify(campaignDetails, null, 2)}
      
      Create a message that:
      - Is personalized and genuine
      - Shows knowledge of their content
      - Clearly states the opportunity
      - Explains mutual benefits
      - Has a clear call-to-action
      - Is concise (under 200 words)
      
      Return JSON with:
      {
        "subject": "Email subject line",
        "body": "Email body",
        "followUpSequence": []
      }
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are an expert at crafting compelling influencer outreach messages.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7
      });

      const message = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: message };
    } catch (error) {
      console.error('Outreach message error:', error);
      return { success: false, error: error.message };
    }
  }

  // 6. Creative Assembly Line Builder
  static async buildCreativePlan(brandInfo, campaignGoals, targetAudience) {
    const prompt = `
      Create a comprehensive creative assembly line plan for a marketing campaign.
      
      Brand Information: ${JSON.stringify(brandInfo, null, 2)}
      Campaign Goals: ${JSON.stringify(campaignGoals, null, 2)}
      Target Audience: ${JSON.stringify(targetAudience, null, 2)}
      
      Develop a complete creative strategy including:
      1. Creative concepts (3-5 ideas)
      2. Visual direction
      3. Messaging framework
      4. Content formats needed
      5. Production timeline
      6. Asset requirements
      7. A/B testing variants
      8. Platform-specific adaptations
      
      Return detailed JSON structure.
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a creative director specializing in multi-platform advertising campaigns.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.8
      });

      const plan = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: plan };
    } catch (error) {
      console.error('Creative plan error:', error);
      return { success: false, error: error.message };
    }
  }

  // 7. AI Ad Copy Generator
  static async generateAdCopy(productInfo, targetAudience, platform, options = {}) {
    const variantCount = options.variantCount || 15;
    
    const prompt = `
      Generate ${variantCount} unique ad copy variations for ${platform} advertising.
      
      Product/Service Information: ${JSON.stringify(productInfo, null, 2)}
      Target Audience: ${JSON.stringify(targetAudience, null, 2)}
      Platform: ${platform}
      
      ${options.keyMessages ? `Key Messages to Include: ${options.keyMessages.join(', ')}` : ''}
      ${options.callToAction ? `Call to Action: ${options.callToAction}` : ''}
      ${options.tone ? `Tone: ${options.tone}` : ''}
      
      For each variation provide:
      - Headline (max 30 characters for most platforms)
      - Description (max 90 characters)
      - Long-form copy (optional)
      - Call-to-action button text
      
      Group into A/B test groups (A, B, C, D, E).
      
      Return JSON array with structure:
      [
        {
          "id": 1,
          "abTestGroup": "A",
          "headline": "...",
          "description": "...",
          "longForm": "...",
          "cta": "...",
          "angle": "..."
        }
      ]
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a world-class copywriter specializing in high-converting ad copy for digital advertising.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.9
      });

      const result = JSON.parse(completion.choices[0].message.content);
      const variations = result.variations || result;
      
      return { 
        success: true, 
        data: {
          variations,
          abTestGroups: [...new Set(variations.map(v => v.abTestGroup))]
        }
      };
    } catch (error) {
      console.error('Ad copy generation error:', error);
      return { success: false, error: error.message };
    }
  }

  // 8. Predictive Budget Allocator
  static async predictBudgetAllocation(historicalData, totalBudget, periodDays = 30) {
    const prompt = `
      Analyze historical campaign data and predict optimal budget allocation.
      
      Historical Performance Data: ${JSON.stringify(historicalData, null, 2)}
      Total Budget: $${totalBudget}
      Period: ${periodDays} days
      
      Consider:
      - Past ROAS by platform
      - Seasonal trends
      - Day-of-week performance
      - Audience behavior patterns
      - Platform-specific costs
      - Conversion rates
      - Customer lifetime value
      
      Provide allocation recommendation with:
      - Platform breakdown (Google, Meta, TikTok, etc.)
      - Daily budget distribution
      - Expected outcomes
      - Confidence intervals
      - Risk assessment
      
      Return JSON with:
      {
        "platformAllocation": [],
        "dailySchedule": [],
        "predictedMetrics": {},
        "confidenceScore": 0-1,
        "recommendations": []
      }
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a data scientist specializing in marketing budget optimization and predictive analytics.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.5
      });

      const allocation = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: allocation };
    } catch (error) {
      console.error('Budget prediction error:', error);
      return { success: false, error: error.message };
    }
  }

  // 9. Social Media Content Scheduler
  static async optimizePostingSchedule(contentCalendar, audienceData, platform) {
    const prompt = `
      Optimize social media posting schedule for maximum engagement.
      
      Content Calendar: ${JSON.stringify(contentCalendar, null, 2)}
      Audience Insights: ${JSON.stringify(audienceData, null, 2)}
      Platform: ${platform}
      
      Analyze and recommend:
      - Best posting times by day
      - Content type timing
      - Frequency recommendations
      - Timezone considerations
      - Peak engagement windows
      
      Return JSON with:
      {
        "optimalSchedule": [
          {
            "day": "Monday",
            "times": ["09:00", "13:00", "18:00"],
            "contentType": "image|video|text",
            "reasoning": "..."
          }
        ],
        "frequencyRecommendation": {},
        "timezoneOptimization": {}
      }
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a social media strategist expert in maximizing organic reach and engagement.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.6
      });

      const schedule = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: schedule };
    } catch (error) {
      console.error('Scheduling optimization error:', error);
      return { success: false, error: error.message };
    }
  }

  static async generateContentForSlot(contentType, topic, brandVoice) {
    const prompt = `
      Generate engaging social media content for a scheduled post.
      
      Content Type: ${contentType}
      Topic: ${topic}
      Brand Voice: ${JSON.stringify(brandVoice, null, 2)}
      
      Create content that:
      - Matches the brand voice
      - Is platform-appropriate
      - Includes relevant hashtags
      - Has a clear hook
      - Encourages engagement
      
      Return JSON with:
      {
        "content": "...",
        "hashtags": [],
        "mediaSuggestions": [],
        "engagementPrompt": "..."
      }
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a social media content creator who crafts viral-worthy posts.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.8
      });

      const content = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: content };
    } catch (error) {
      console.error('Content generation error:', error);
      return { success: false, error: error.message };
    }
  }

  // 10. Synthetic Signal Filter
  static async analyzeTrafficQuality(trafficData, campaignData) {
    const prompt = `
      Analyze traffic data to detect synthetic signals (botnets, AI agents, click farms).
      
      Traffic Data: ${JSON.stringify(trafficData, null, 2)}
      Campaign Context: ${JSON.stringify(campaignData, null, 2)}
      
      Look for indicators of:
      - Bot traffic patterns
      - Click farm activity
      - AI agent interactions
      - Invalid clicks
      - Fraudulent conversions
      
      Red flags:
      - Unusual click velocity
      - Geographic anomalies
      - Device/browser inconsistencies
      - Time-on-page patterns
      - Conversion rate discrepancies
      
      Return JSON with:
      {
        "totalClicks": number,
        "validClicks": number,
        "suspiciousClicks": number,
        "botTrafficPercentage": 0-100,
        "aiAgentTrafficPercentage": 0-100,
        "fraudIndicators": [],
        "riskScore": 0-100,
        "recommendations": [],
        "detailedAnalysis": {}
      }
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a fraud detection specialist analyzing digital advertising traffic for authenticity.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3
      });

      const analysis = JSON.parse(completion.choices[0].message.content);
      return { success: true, data: analysis };
    } catch (error) {
      console.error('Traffic analysis error:', error);
      return { success: false, error: error.message };
    }
  }

  // Integration helpers for external APIs
  static async callGoogleAdsAPI(endpoint, params) {
    // Placeholder for Google Ads API integration
    // In production, use @googleads/google-ads package
    console.log('Google Ads API call:', endpoint, params);
    return { success: true, data: {} };
  }

  static async callMetaAdsAPI(endpoint, params) {
    // Placeholder for Meta Ads API integration
    const accessToken = process.env.META_ACCESS_TOKEN;
    try {
      const response = await axios.get(
        `https://graph.facebook.com/v18.0/${endpoint}`,
        {
          params: { access_token: accessToken, ...params },
          headers: { 'Content-Type': 'application/json' }
        }
      );
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Meta Ads API error:', error.message);
      return { success: false, error: error.message };
    }
  }

  static async callTikTokAdsAPI(endpoint, params) {
    // Placeholder for TikTok Ads API integration
    const accessToken = process.env.TIKTOK_ACCESS_TOKEN;
    try {
      const response = await axios.post(
        `https://business-api.tiktok.com/open_api/v1.3/${endpoint}`,
        params,
        {
          headers: {
            'Access-Token': accessToken,
            'Content-Type': 'application/json'
          }
        }
      );
      return { success: true, data: response.data };
    } catch (error) {
      console.error('TikTok Ads API error:', error.message);
      return { success: false, error: error.message };
    }
  }
}

module.exports = AIService;
