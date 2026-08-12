const OpenAI = require('openai');

class AIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    
    if (this.apiKey) {
      this.openai = new OpenAI({
        apiKey: this.apiKey
      });
      console.log('🤖 OpenAI service initialized');
    } else {
      console.warn('⚠️  OpenAI API key not configured. AI recommendations will use fallback logic.');
      this.openai = null;
    }
  }

  /**
   * Get AI recommendation for whether a tab should be kept active
   * @param {Object} params - Tab information
   * @returns {Promise<Object>} Recommendation result
   */
  async getRecommendation({ url, title, domain, activityData }) {
    // If OpenAI is not configured, use fallback logic
    if (!this.openai) {
      return this.getFallbackRecommendation(activityData);
    }

    try {
      const prompt = this.buildPrompt(url, title, domain, activityData);
      
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are an intelligent tab management assistant. Your job is to analyze user browsing patterns and recommend whether a browser tab should be kept active or can be safely suspended to save memory.
            
Analyze the following factors:
1. Domain type and importance (productivity tools, communication, research, entertainment, etc.)
2. Visit frequency and recency
3. Page title and content type
4. User behavior patterns

Respond with a JSON object containing:
- keepActive: boolean (true if the tab should remain active)
- confidence: number between 0 and 1 (confidence level in the recommendation)
- reason: string (brief explanation of the decision)`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 200,
        response_format: { type: 'json_object' }
      });

      const result = JSON.parse(response.choices[0].message.content);
      
      return {
        keepActive: result.keepActive || false,
        confidence: result.confidence || 0.5,
        reason: result.reason || 'AI recommendation based on browsing patterns'
      };

    } catch (error) {
      console.error('OpenAI API error:', error.message);
      // Fallback to local logic on API error
      return this.getFallbackRecommendation(activityData);
    }
  }

  /**
   * Fallback recommendation logic when AI is not available
   */
  getFallbackRecommendation(activityData) {
    const { visitCount, lastVisited, titles } = activityData;
    
    // Domains that should typically stay active
    const productivityDomains = [
      'gmail.com', 'outlook.com', 'calendar.google.com',
      'docs.google.com', 'notion.so', 'trello.com',
      'slack.com', 'teams.microsoft.com', 'zoom.us',
      'github.com', 'gitlab.com', 'stackoverflow.com'
    ];
    
    const domain = activityData.domain || '';
    
    // Check if it's a high-frequency domain
    const isProductivityDomain = productivityDomains.some(d => domain.includes(d));
    
    // High visit count suggests importance
    const isFrequentlyUsed = visitCount >= 10;
    
    // Recently visited (within last hour)
    const isRecent = lastVisited && (Date.now() - lastVisited) < 3600000;
    
    // Determine recommendation
    let keepActive = false;
    let confidence = 0.5;
    let reason = '';
    
    if (isProductivityDomain) {
      keepActive = true;
      confidence = 0.8;
      reason = 'Productivity/communication tool - likely needed soon';
    } else if (isFrequentlyUsed && isRecent) {
      keepActive = true;
      confidence = 0.7;
      reason = 'Frequently visited and recently used';
    } else if (isFrequentlyUsed) {
      keepActive = false;
      confidence = 0.6;
      reason = 'Frequently visited but not recently active - can be suspended';
    } else {
      keepActive = false;
      confidence = 0.5;
      reason = 'Low activity pattern - safe to suspend';
    }
    
    return { keepActive, confidence, reason };
  }

  /**
   * Build prompt for OpenAI API
   */
  buildPrompt(url, title, domain, activityData) {
    return `
Analyze this browser tab and recommend if it should be kept active or suspended:

**Tab Information:**
- URL: ${url}
- Title: ${title}
- Domain: ${domain}

**User Activity Patterns:**
- Total visits: ${activityData.visitCount}
- Last visited: ${activityData.lastVisited ? new Date(activityData.lastVisited).toISOString() : 'Never'}
- Recent titles: ${activityData.titles.slice(0, 5).join(', ') || 'N/A'}
- Visit history (last 10 timestamps): ${activityData.visitHistory.slice(-10).length} records

**Decision Criteria:**
Consider:
1. Is this a productivity tool or communication platform?
2. Does the user frequently return to this tab?
3. How recently was this tab active?
4. What type of content does this page contain?

Provide your recommendation as a JSON object with: keepActive (boolean), confidence (0-1), and reason (string).
`;
  }

  /**
   * Learn from user corrections (when user manually wakes a suspended tab)
   */
  async learnFromCorrection(domain, wasSuspended, userWokeIt) {
    if (!this.openai) return;

    try {
      // Log the correction for future learning
      console.log(`📚 Learning from user behavior: ${domain} - ${userWokeIt ? 'woke up' : 'left suspended'}`);
      
      // In a more advanced implementation, you could:
      // 1. Store this feedback in the database
      // 2. Fine-tune the AI model periodically
      // 3. Adjust weights in the fallback logic
      
    } catch (error) {
      console.error('Error learning from correction:', error);
    }
  }
}

module.exports = AIService;
