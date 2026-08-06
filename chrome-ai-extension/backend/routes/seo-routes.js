const express = require('express');
const router = express.Router();
const db = require('../config/database');
const axios = require('axios');
const logger = require('../config/logger');

// Get SEO metrics for a URL
router.get('/metrics', async (req, res) => {
  try {
    const { url } = req.query;
    
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    const dbInstance = db.getDb();
    
    // Check cache first
    const cachedStmt = dbInstance.prepare(`
      SELECT * FROM seo_cache 
      WHERE url = ? AND expires_at > datetime('now')
    `);
    const cached = cachedStmt.get(url);
    
    if (cached) {
      return res.json({ 
        metrics: {
          domainAuthority: cached.domain_authority,
          pageAuthority: cached.page_authority,
          backlinksCount: cached.backlinks_count,
          keywords: JSON.parse(cached.keywords || '[]'),
          cached: true
        }
      });
    }

    // Fetch from external APIs (mock implementation - replace with actual API calls)
    const metrics = await fetchSEOMetrics(url);
    
    // Cache the results
    const insertStmt = dbInstance.prepare(`
      INSERT OR REPLACE INTO seo_cache 
      (id, url, domain_authority, page_authority, backlinks_count, keywords, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now', '+1 day'))
    `);
    
    insertStmt.run(
      `seo_${Date.now()}`,
      url,
      metrics.domainAuthority,
      metrics.pageAuthority,
      metrics.backlinksCount,
      JSON.stringify(metrics.keywords)
    );
    
    res.json({ metrics, cached: false });
  } catch (error) {
    logger.error('Error fetching SEO metrics:', error);
    res.status(500).json({ error: 'Failed to fetch SEO metrics' });
  }
});

// Extract keywords from page content
router.post('/keywords', async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    // Simple keyword extraction (can be enhanced with AI service)
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);
    
    const wordCount = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });
    
    const keywords = Object.entries(wordCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count }));
    
    res.json({ keywords });
  } catch (error) {
    logger.error('Error extracting keywords:', error);
    res.status(500).json({ error: 'Failed to extract keywords' });
  }
});

// Analyze page structure for SEO
router.post('/analyze', async (req, res) => {
  try {
    const { html, url } = req.body;
    
    if (!html) {
      return res.status(400).json({ error: 'HTML content is required' });
    }

    const analysis = {
      title: extractTag(html, 'title'),
      metaDescription: extractMetaTag(html, 'description'),
      h1Tags: extractAllTags(html, 'h1'),
      h2Tags: extractAllTags(html, 'h2').length,
      imagesCount: (html.match(/<img[^>]*>/gi) || []).length,
      imagesWithoutAlt: (html.match(/<img[^>]*(?!alt=)[^>]*>/gi) || []).length,
      linksInternal: 0,
      linksExternal: 0,
      wordCount: (html.replace(/<[^>]*>/g, '').match(/\b\w+\b/g) || []).length,
      loadTime: null,
      mobileFriendly: null,
      issues: []
    };

    // Count internal/external links
    const links = html.match(/<a[^>]*href=["']([^"']*)["'][^>]*>/gi) || [];
    links.forEach(link => {
      const href = link.match(/href=["']([^"']*)["']/i);
      if (href && href[1]) {
        if (href[1].startsWith('http') && !href[1].includes(url?.split('/')[2])) {
          analysis.linksExternal++;
        } else {
          analysis.linksInternal++;
        }
      }
    });

    // Generate issues
    if (!analysis.title) analysis.issues.push('Missing title tag');
    if (analysis.title && analysis.title.length > 60) analysis.issues.push('Title too long (>60 characters)');
    if (!analysis.metaDescription) analysis.issues.push('Missing meta description');
    if (analysis.metaDescription && analysis.metaDescription.length > 160) analysis.issues.push('Meta description too long');
    if (analysis.h1Tags.length === 0) analysis.issues.push('Missing H1 tag');
    if (analysis.h1Tags.length > 1) analysis.issues.push('Multiple H1 tags found');
    if (analysis.imagesWithoutAlt > 0) analysis.issues.push(`${analysis.imagesWithoutAlt} images missing alt text`);

    res.json({ analysis });
  } catch (error) {
    logger.error('Error analyzing page:', error);
    res.status(500).json({ error: 'Failed to analyze page' });
  }
});

// Helper functions
async function fetchSEOMetrics(url) {
  // Mock implementation - replace with actual API calls to Moz, Ahrefs, etc.
  const domain = new URL(url).hostname;
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  return {
    domainAuthority: Math.floor(Math.random() * 100),
    pageAuthority: Math.floor(Math.random() * 100),
    backlinksCount: Math.floor(Math.random() * 10000),
    keywords: ['keyword1', 'keyword2', 'keyword3']
  };
}

function extractTag(html, tagName) {
  const regex = new RegExp(`<${tagName}[^>]*>(.*?)</${tagName}>`, 'i');
  const match = html.match(regex);
  return match ? match[1].trim() : null;
}

function extractMetaTag(html, name) {
  const regex = new RegExp(`<meta[^>]*name=["']${name}["'][^>]*content=["']([^"']*)["'][^>]*>`, 'i');
  const match = html.match(regex);
  return match ? match[1] : null;
}

function extractAllTags(html, tagName) {
  const regex = new RegExp(`<${tagName}[^>]*>(.*?)</${tagName}>`, 'gi');
  const matches = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    matches.push(match[1].trim());
  }
  return matches;
}

module.exports = router;
