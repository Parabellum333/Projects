const express = require('express');
const router = express.Router();
const axios = require('axios');
const db = require('../db/database');
const { ensureAuthenticated, getShopById } = require('../middleware/auth');

// Tones for descriptions
const TONES = [
  'Profesionist',
  'Prietenos',
  'Persuasiv',
  'Scurt (SEO)',
  'Entuziast',
  'Elegant',
  'Tehnic',
  'Emoțional',
  'Urgent',
  'Minimalist'
];

// Generate descriptions using OpenAI
router.post('/generate', ensureAuthenticated, async (req, res) => {
  try {
    const { productName, features, targetAudience } = req.body;
    
    if (!productName || !features) {
      return res.status(400).json({ error: 'Product name and features are required' });
    }
    
    const prompt = `Generează 10 descrieri de produs diferite pentru un produs numit "${productName}".
    
Caracteristici principale:
${features}

Public țintă: ${targetAudience || 'General'}

Folosește următoarele tonuri în ordine:
1. Profesionist
2. Prietenos
3. Persuasiv
4. Scurt (optimizat SEO)
5. Entuziast
6. Elegant
7. Tehnic
8. Emoțional
9. Urgent
10. Minimalist

Format răspuns JSON:
{
  "descriptions": [
    {"tone": "Profesionist", "description": "..."},
    ...
  ]
}`;

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4',
        messages: [
          { role: 'system', content: 'Ești un expert în copywriting pentru e-commerce.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 2000
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const content = response.data.choices[0].message.content;
    let parsed;
    
    try {
      // Try to parse as JSON
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found');
      }
    } catch (e) {
      // Fallback: parse manually
      parsed = { descriptions: TONES.map((tone, i) => ({
        tone,
        description: `Descriere ${i + 1} pentru ${productName}`
      }))};
    }
    
    // Save to database
    const productStmt = db.prepare(`
      INSERT INTO products (shop_id, shopify_product_id, product_name) 
      VALUES (?, ?, ?)
      ON CONFLICT(shop_id, shopify_product_id) DO UPDATE SET 
        product_name = excluded.product_name,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    const tempProductId = Date.now().toString();
    const result = productStmt.run(req.session.shopId, tempProductId, productName);
    const productId = result.lastInsertRowid;
    
    const descStmt = db.prepare(`
      INSERT INTO descriptions (product_id, tone, description) 
      VALUES (?, ?, ?)
    `);
    
    parsed.descriptions.forEach(desc => {
      descStmt.run(productId, desc.tone, desc.description);
    });
    
    res.json({ 
      success: true, 
      descriptions: parsed.descriptions,
      productId 
    });
  } catch (error) {
    console.error('Generate error:', error);
    res.status(500).json({ 
      error: 'Failed to generate descriptions',
      details: error.message 
    });
  }
});

// Save description to Shopify
router.post('/save-to-shopify', ensureAuthenticated, async (req, res) => {
  try {
    const { productId, description, shopifyProductId } = req.body;
    
    if (!description || !shopifyProductId) {
      return res.status(400).json({ error: 'Description and product ID are required' });
    }
    
    const shop = getShopById(req.session.shopId);
    
    // Update product in Shopify
    const response = await axios.put(
      `https://${shop.shop_domain}/admin/api/2024-01/products/${shopifyProductId}.json`,
      {
        product: {
          id: parseInt(shopifyProductId),
          body_html: description
        }
      },
      {
        headers: {
          'X-Shopify-Access-Token': shop.access_token,
          'Content-Type': 'application/json'
        }
      }
    );
    
    res.json({ 
      success: true, 
      message: 'Description saved to Shopify',
      product: response.data.product 
    });
  } catch (error) {
    console.error('Save to Shopify error:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to save to Shopify',
      details: error.response?.data?.errors || error.message 
    });
  }
});

// Get all products from Shopify
router.get('/shopify-products', ensureAuthenticated, async (req, res) => {
  try {
    const shop = getShopById(req.session.shopId);
    
    const response = await axios.get(
      `https://${shop.shop_domain}/admin/api/2024-01/products.json?limit=50`,
      {
        headers: {
          'X-Shopify-Access-Token': shop.access_token
        }
      }
    );
    
    res.json({ products: response.data.products });
  } catch (error) {
    console.error('Fetch products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

module.exports = router;
