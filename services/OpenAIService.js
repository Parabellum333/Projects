const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async generateContent(prompt, maxTokens = 2000) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a helpful AI assistant.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: maxTokens,
        temperature: 0.7
      });
      return completion.choices[0].message.content;
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw error;
    }
  }

  // Content Repurposer
  async repurposeContent(content, targetType) {
    const prompts = {
      twitter_thread: `Transform this blog post into an engaging Twitter/X thread (8-10 tweets). Each tweet should be under 280 characters and use appropriate emojis:\n\n${content}`,
      youtube_script: `Convert this content into a YouTube video script with intro, main points, and call-to-action. Include timestamps and visual cues:\n\n${content}`,
      linkedin_post: `Create a professional LinkedIn post from this content. Use a conversational tone, include relevant hashtags, and end with a question to encourage engagement:\n\n${content}`,
      instagram_reel: `Create an Instagram Reel script from this content. Include scene descriptions, text overlays, captions, and trending audio suggestions:\n\n${content}`
    };

    return await this.generateContent(prompts[targetType] || prompts.twitter_thread);
  }

  // Lead Generation Analysis
  async analyzeLead(profileData) {
    const prompt = `Analyze this potential lead profile and provide:\n1. Lead score (1-100)\n2. Key qualifications\n3. Recommended approach\n4. Pain points we can address\n\nProfile:\n${profileData}`;
    
    return await this.generateContent(prompt, 1500);
  }

  // Resume Builder
  async buildResume(userData, jobDescription) {
    const prompt = `Create an optimized resume and cover letter for this candidate:\n\nCandidate Info:\n${userData}\n\nJob Description:\n${jobDescription}\n\nProvide:\n1. ATS-optimized resume with proper formatting\n2. Personalized cover letter highlighting relevant experience`;
    
    return await this.generateContent(prompt, 3000);
  }

  // Social Media Posts
  async generateSocialPost(topic, platform) {
    const prompts = {
      facebook: `Create an engaging Facebook post about: ${topic}. Include emojis and 3-5 relevant hashtags.`,
      instagram: `Create an Instagram post caption about: ${topic}. Include emojis, line breaks for readability, and 10-15 relevant hashtags.`,
      twitter: `Create a Twitter post about: ${topic}. Keep it under 280 characters, include 1-2 emojis and 2-3 hashtags.`,
      linkedin: `Create a professional LinkedIn post about: ${topic}. Use a business-appropriate tone and include 3-5 industry hashtags.`,
      tiktok: `Create a TikTok video concept and caption about: ${topic}. Include trending elements and 5-8 hashtags.`
    };

    return await this.generateContent(prompts[platform] || prompts.twitter, 1000);
  }

  // Translation
  async translate(text, sourceLang, targetLang) {
    const prompt = `Translate the following text from ${sourceLang} to ${targetLang}. Ensure cultural adaptation and natural phrasing:\n\n${text}`;
    
    return await this.generateContent(prompt, 2000);
  }

  // Legal Document Summarizer
  async summarizeLegalDocument(documentText) {
    const prompt = `Summarize this legal document in plain language:\n\n${documentText}\n\nProvide:\n1. Executive summary (2-3 sentences)\n2. Key terms and obligations\n3. Important dates and deadlines\n4. Potential risks or concerns\n5. Action items required`;
    
    return await this.generateContent(prompt, 2500);
  }

  // E-commerce Product Description
  async generateProductDescription(productName, features, platform) {
    const platformStyles = {
      shopify: 'engaging and brand-focused',
      emag: 'detailed and specification-heavy',
      olx: 'concise and value-focused'
    };

    const prompt = `Write a product description for "${productName}" optimized for ${platform} (${platformStyles[platform]} style).\n\nFeatures:\n${features}\n\nInclude:\n- Compelling headline\n- Benefits-focused bullet points\n- SEO keywords\n- Call-to-action`;
    
    return await this.generateContent(prompt, 1500);
  }

  // Email Response Generator
  async generateEmailResponse(emailContent, category) {
    const categoryPrompts = {
      inquiry: 'Write a friendly, informative response to this customer inquiry.',
      complaint: 'Write an empathetic, solution-oriented response to this complaint.',
      sales: 'Write a persuasive but not pushy sales response.',
      support: 'Write a clear, step-by-step technical support response.',
      general: 'Write a professional, helpful general response.'
    };

    const prompt = `${categoryPrompts[category] || categoryPrompts.general}\n\nOriginal email:\n${emailContent}`;
    
    return await this.generateContent(prompt, 1500);
  }

  // Code Assistant
  async assistWithCode(code, language, operation) {
    const operations = {
      complete: 'Complete this code snippet with best practices:',
      debug: 'Find and fix bugs in this code. Explain the issues and solutions:',
      explain: 'Explain what this code does in simple terms:',
      optimize: 'Optimize this code for performance and readability:',
      convert: `Convert this code to ${language}:` 
    };

    const prompt = `${operations[operation] || operations.explain}\n\n${code}`;
    
    return await this.generateContent(prompt, 2500);
  }
}

module.exports = new OpenAIService();
