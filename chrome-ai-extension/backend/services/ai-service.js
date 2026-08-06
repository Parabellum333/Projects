const OpenAI = require('openai');
const logger = require('../config/logger');

class AIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async generateSummary(text, maxLength = 500) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that summarizes text concisely and accurately.'
          },
          {
            role: 'user',
            content: `Summarize the following text in ${maxLength} words or less:\n\n${text}`
          }
        ],
        max_tokens: Math.max(100, maxLength * 2),
        temperature: 0.7
      });

      return completion.choices[0].message.content;
    } catch (error) {
      logger.error('Error generating summary:', error);
      throw error;
    }
  }

  async chatWithAI(messages, context = '') {
    try {
      const systemMessage = {
        role: 'system',
        content: 'You are a helpful AI assistant integrated into a Chrome extension. Provide clear, concise, and helpful responses.' + (context ? ` Context: ${context}` : '')
      };

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [systemMessage, ...messages],
        max_tokens: 1000,
        temperature: 0.7
      });

      return completion.choices[0].message.content;
    } catch (error) {
      logger.error('Error chatting with AI:', error);
      throw error;
    }
  }

  async rewriteText(text, style = 'professional') {
    try {
      const styleInstructions = {
        professional: 'Rewrite this text in a professional tone',
        casual: 'Rewrite this text in a casual, friendly tone',
        academic: 'Rewrite this text in an academic style',
        concise: 'Make this text more concise while keeping the meaning',
        expanded: 'Expand on this text with more details'
      };

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a writing assistant that helps improve text quality.'
          },
          {
            role: 'user',
            content: `${styleInstructions[style] || styleInstructions.professional}:\n\n${text}`
          }
        ],
        max_tokens: 1000,
        temperature: 0.7
      });

      return completion.choices[0].message.content;
    } catch (error) {
      logger.error('Error rewriting text:', error);
      throw error;
    }
  }

  async checkGrammar(text) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a grammar expert. Identify and correct grammar, spelling, and punctuation errors. Return JSON with: corrections (array of {original, corrected, type}), correctedText, score (0-100).'
          },
          {
            role: 'user',
            content: `Check grammar and spelling: "${text}"`
          }
        ],
        response_format: { type: 'json_object' },
        max_tokens: 500,
        temperature: 0.3
      });

      return JSON.parse(completion.choices[0].message.content);
    } catch (error) {
      logger.error('Error checking grammar:', error);
      throw error;
    }
  }

  async extractKeywords(text, maxKeywords = 10) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'Extract the most important keywords and phrases from the text. Return a JSON array of strings.'
          },
          {
            role: 'user',
            content: `Extract top ${maxKeywords} keywords: "${text}"`
          }
        ],
        response_format: { type: 'json_object' },
        max_tokens: 300,
        temperature: 0.3
      });

      const result = JSON.parse(completion.choices[0].message.content);
      return result.keywords || [];
    } catch (error) {
      logger.error('Error extracting keywords:', error);
      throw error;
    }
  }

  async chatWithPDF(text, question) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are analyzing a PDF document. Answer questions based on the provided text. If you cannot find the answer, say so clearly.'
          },
          {
            role: 'user',
            content: `Document content:\n${text}\n\nQuestion: ${question}`
          }
        ],
        max_tokens: 1000,
        temperature: 0.5
      });

      return completion.choices[0].message.content;
    } catch (error) {
      logger.error('Error chatting with PDF:', error);
      throw error;
    }
  }
}

module.exports = new AIService();
