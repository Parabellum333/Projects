const OpenAI = require('openai');
const config = require('../config');

const openai = new OpenAI({
  apiKey: config.openai.apiKey
});

class OpenAIService {
  /**
   * Classify email into categories and determine urgency
   * @param {string} subject - Email subject
   * @param {string} body - Email body content
   * @returns {Promise<{category: string, urgencyLevel: string}>}
   */
  static async classifyEmail(subject, body) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are an email classification assistant. Classify emails into one of these categories:
            - urgent: Important business emails, time-sensitive matters, critical issues
            - social: Personal emails, social media notifications, networking
            - promotions: Marketing emails, newsletters, sales offers
            - spam: Unsolicited emails, suspicious content, phishing attempts
            
            Also determine urgency level: high, medium, or low
            
            Respond ONLY with a JSON object in this format:
            {"category": "category_name", "urgencyLevel": "high|medium|low"}`
          },
          {
            role: 'user',
            content: `Subject: ${subject}\n\nBody: ${body.substring(0, 1000)}`
          }
        ],
        temperature: 0.3,
        max_tokens: 100
      });

      const response = JSON.parse(completion.choices[0].message.content);
      return {
        category: response.category || 'social',
        urgencyLevel: response.urgencyLevel || 'low'
      };
    } catch (error) {
      console.error('Error classifying email:', error.message);
      // Default classification if API fails
      return {
        category: 'social',
        urgencyLevel: 'low'
      };
    }
  }

  /**
   * Generate automated response for urgent emails
   * @param {string} subject - Email subject
   * @param {string} body - Email body content
   * @param {string} sender - Sender email address
   * @returns {Promise<string>} Generated response text
   */
  static async generateResponse(subject, body, sender) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are a professional email assistant. Generate a polite, concise, and professional automated response for urgent business emails.
            The response should:
            - Acknowledge receipt of the email
            - Indicate that the matter is being addressed
            - Provide a reasonable timeframe for a detailed response
            - Be courteous and professional
            - Be approximately 3-4 sentences`
          },
          {
            role: 'user',
            content: `Please generate an automated response for this urgent email:\n\nSubject: ${subject}\n\nFrom: ${sender}\n\nMessage: ${body.substring(0, 500)}`
          }
        ],
        temperature: 0.7,
        max_tokens: 200
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating response:', error.message);
      return 'Thank you for your email. We have received your message and will respond as soon as possible.';
    }
  }

  /**
   * Prioritize emails based on multiple factors
   * @param {Array} emails - Array of email objects
   * @returns {Promise<Array>} Sorted array of emails with priority scores
   */
  static async prioritizeEmails(emails) {
    const priorityScores = [];

    for (const email of emails) {
      let score = 0;

      // Base score from urgency level
      if (email.urgencyLevel === 'high') score += 30;
      else if (email.urgencyLevel === 'medium') score += 20;
      else score += 10;

      // Category bonus
      if (email.category === 'urgent') score += 40;
      else if (email.category === 'social') score += 20;
      else if (email.category === 'promotions') score += 10;
      else if (email.category === 'spam') score -= 50;

      // Recency bonus (newer emails get higher priority)
      const hoursSinceReceived = (Date.now() - new Date(email.received_at).getTime()) / (1000 * 60 * 60);
      if (hoursSinceReceived < 2) score += 20;
      else if (hoursSinceReceived < 24) score += 15;
      else if (hoursSinceReceived < 72) score += 10;

      priorityScores.push({
        ...email,
        priorityScore: Math.max(0, Math.min(100, score))
      });
    }

    // Sort by priority score descending
    return priorityScores.sort((a, b) => b.priorityScore - a.priorityScore);
  }
}

module.exports = OpenAIService;
