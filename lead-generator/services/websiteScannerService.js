const axios = require('axios');
const cheerio = require('cheerio');

class WebsiteScannerService {
  constructor() {
    this.timeout = 5000; // 5 seconds timeout
  }

  async scanWebsite(url) {
    console.log(`Scanning website: ${url}`);
    
    try {
      const response = await axios.get(url, {
        timeout: this.timeout,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LeadGeneratorBot/1.0)',
        },
      });

      const $ = cheerio.load(response.data);
      
      // Extract contact information
      const email = this.extractEmails(response.data);
      const phone = this.extractPhones(response.data);
      const socialLinks = this.extractSocialLinks($);
      
      // Extract company info
      const companyName = this.extractCompanyName($, url);
      const description = this.extractDescription($);

      return {
        success: true,
        data: {
          url: url,
          emails: email,
          phones: phone,
          social_links: socialLinks,
          company_name: companyName,
          description: description,
        },
      };
    } catch (error) {
      console.error(`Error scanning website ${url}:`, error.message);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  extractEmails(html) {
    const emailRegex = /[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}/g;
    const matches = html.match(emailRegex) || [];
    return [...new Set(matches)]; // Remove duplicates
  }

  extractPhones(html) {
    const phoneRegex = /[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}/g;
    const matches = html.match(phoneRegex) || [];
    return [...new Set(matches)]; // Remove duplicates
  }

  extractSocialLinks($) {
    const socialLinks = {};
    const socialDomains = {
      'linkedin.com': 'linkedin',
      'twitter.com': 'twitter',
      'x.com': 'twitter',
      'facebook.com': 'facebook',
      'instagram.com': 'instagram',
    };

    $('a[href]').each((i, element) => {
      const href = $(element).attr('href');
      for (const [domain, platform] of Object.entries(socialDomains)) {
        if (href.includes(domain)) {
          socialLinks[platform] = href;
          break;
        }
      }
    });

    return socialLinks;
  }

  extractCompanyName($, url) {
    // Try to get from title
    let name = $('title').text().trim();
    
    // Try meta tags
    const ogTitle = $('meta[property="og:title"]').attr('content');
    if (ogTitle) name = ogTitle;
    
    const metaTitle = $('meta[name="title"]').attr('content');
    if (metaTitle) name = metaTitle;
    
    // Fallback to domain name
    if (!name) {
      try {
        const domain = new URL(url).hostname;
        name = domain.replace('www.', '').split('.')[0];
      } catch (e) {
        name = 'Unknown Company';
      }
    }
    
    return name;
  }

  extractDescription($) {
    // Try meta description
    let description = $('meta[name="description"]').attr('content');
    
    if (!description) {
      description = $('meta[property="og:description"]').attr('content');
    }
    
    // Fallback to first paragraph
    if (!description) {
      description = $('p').first().text().trim().substring(0, 200);
    }
    
    return description || '';
  }

  async findContactPages(baseUrl) {
    const contactPaths = ['/contact', '/contact-us', '/about', '/team', '/about-us'];
    const foundPages = [];
    
    for (const path of contactPaths) {
      try {
        const url = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) + path : baseUrl + path;
        const response = await axios.get(url, {
          timeout: 3000,
          validateStatus: (status) => status < 500,
        });
        
        if (response.status === 200) {
          foundPages.push(url);
        }
      } catch (error) {
        // Page doesn't exist, continue
      }
    }
    
    return foundPages;
  }
}

module.exports = new WebsiteScannerService();
