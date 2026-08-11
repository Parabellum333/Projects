const OpenAI = require('openai');
const config = require('../config/config');

class AIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey
    });
  }

  async generateStoreInfo(niche) {
    const prompt = `You are an expert e-commerce consultant. Generate a compelling Shopify store for the niche: "${niche}".
    
    Provide the following in JSON format:
    {
      "storeName": "A catchy, memorable store name (2-3 words)",
      "slogan": "A short, catchy slogan (max 10 words)",
      "description": "A compelling store description (2-3 sentences) that highlights unique value proposition",
      "targetAudience": "Description of target customers",
      "brandVoice": "Brand personality (e.g., friendly, professional, luxury)"
    }`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are an expert e-commerce brand consultant specializing in dropshipping stores.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.8,
        response_format: { type: 'json_object' }
      });

      return JSON.parse(completion.choices[0].message.content);
    } catch (error) {
      console.error('Error generating store info:', error.message);
      throw new Error('Failed to generate store information');
    }
  }

  async generateProducts(niche, count = 30) {
    const prompt = `Generate ${count} dropshipping products for a Shopify store in the "${niche}" niche.
    
    For each product, provide:
    - title: Catchy product name (max 60 characters)
    - description: Detailed product description with benefits (3-4 sentences)
    - vendor: Supplier name (can be generic like "Premium Supplies Co")
    - productType: Product category
    - tags: 5-7 relevant tags comma-separated
    - price: Realistic retail price in USD (between 15-200)
    - comparePrice: Original price showing discount (about 20-40% higher than price)
    - sku: Simple SKU code
    - seoTitle: SEO-optimized title (max 60 characters)
    - seoDescription: SEO meta description (max 160 characters)
    
    Return ONLY a valid JSON array of products. Each product must have all fields.`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are an expert e-commerce product manager specializing in dropshipping product selection and SEO optimization.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' }
      });

      const response = JSON.parse(completion.choices[0].message.content);
      
      // Handle both array and object with products key
      const products = Array.isArray(response) ? response : response.products || [];
      
      return products.slice(0, count);
    } catch (error) {
      console.error('Error generating products:', error.message);
      throw new Error('Failed to generate products');
    }
  }

  async generateProductDescription(productName, niche, features = []) {
    const prompt = `Write an compelling product description for "${productName}" in the ${niche} niche.
    
    Key features to highlight: ${features.join(', ') || 'High quality, great value'}
    
    Include:
    - Attention-grabbing opening
    - Key benefits (not just features)
    - Emotional appeal
    - Call to action
    
    Keep it under 500 characters. Return only the description text.`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an expert copywriter specializing in e-commerce product descriptions.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 200
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating product description:', error.message);
      return null;
    }
  }

  async generateSEOContent(title, niche, type = 'product') {
    const prompt = `Generate SEO-optimized content for a ${type} titled "${title}" in the ${niche} niche.
    
    Return JSON:
    {
      "seoTitle": "SEO title under 60 characters with primary keyword",
      "seoDescription": "Meta description under 160 characters with call-to-action",
      "keywords": ["array", "of", "relevant", "keywords"]
    }`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an SEO specialist with expertise in e-commerce.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.6,
        response_format: { type: 'json_object' }
      });

      return JSON.parse(completion.choices[0].message.content);
    } catch (error) {
      console.error('Error generating SEO content:', error.message);
      return null;
    }
  }

  async generateCollections(niche, products) {
    const prompt = `Based on these products in the "${niche}" niche, suggest 5-8 collection categories.
    
    Products: ${products.slice(0, 10).map(p => p.title).join(', ')}...
    
    Return JSON array of collections with:
    - title: Collection name
    - description: Brief description (1-2 sentences)
    - handle: URL-friendly slug`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an e-commerce merchandising expert.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.6,
        response_format: { type: 'json_object' }
      });

      const response = JSON.parse(completion.choices[0].message.content);
      return response.collections || response.categories || [];
    } catch (error) {
      console.error('Error generating collections:', error.message);
      return [];
    }
  }

  async generatePolicies(storeName, niche) {
    const prompt = `Generate standard e-commerce policies for "${storeName}" selling ${niche} products.
    
    Return JSON with:
    {
      "shippingPolicy": "Standard shipping policy (2-3 paragraphs)",
      "refundPolicy": "Refund/return policy (2-3 paragraphs)",
      "privacyPolicy": "Brief privacy policy summary",
      "termsOfService": "Terms of service summary"
    }`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a legal consultant specializing in e-commerce policies.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.5,
        response_format: { type: 'json_object' }
      });

      return JSON.parse(completion.choices[0].message.content);
    } catch (error) {
      console.error('Error generating policies:', error.message);
      return null;
    }
  }
}

module.exports = new AIService();
