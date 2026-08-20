const db = require('../config/database');

class CashbackService {
  // Initialize default cashback offers
  initializeDefaultOffers() {
    const defaultOffers = [
      { provider: 'Rakuten', store_domain: 'amazon.com', rate: 3.0, description: '3% cashback la Amazon' },
      { provider: 'Rakuten', store_domain: 'ebay.com', rate: 2.5, description: '2.5% cashback la eBay' },
      { provider: 'TopCashback', store_domain: 'amazon.de', rate: 2.0, description: '2% cashback la Amazon DE' },
      { provider: 'Honey', store_domain: 'aliexpress.com', rate: 4.0, description: '4% cashback la AliExpress' },
      { provider: 'Rakuten', store_domain: 'booking.com', rate: 5.0, description: '5% cashback la Booking.com' },
      { provider: 'TopCashback', store_domain: 'emag.ro', rate: 1.5, description: '1.5% cashback la eMAG' },
      { provider: 'Rakuten', store_domain: 'nike.com', rate: 3.5, description: '3.5% cashback la Nike' },
      { provider: 'Honey', store_domain: 'zalando.ro', rate: 2.0, description: '2% cashback la Zalando' }
    ];

    const stmt = db.prepare(`
      INSERT OR IGNORE INTO cashback_offers (provider, store_domain, rate, description)
      VALUES (?, ?, ?, ?)
    `);

    defaultOffers.forEach(offer => {
      try {
        stmt.run(offer.provider, offer.store_domain, offer.rate, offer.description);
      } catch (error) {
        console.error('Error inserting default offer:', error);
      }
    });
  }

  // Get cashback offers for a URL
  getCashbackOffers(url) {
    try {
      // Extract domain from URL
      const domain = this.extractDomain(url);
      
      const stmt = db.prepare(`
        SELECT * FROM cashback_offers 
        WHERE store_domain LIKE ? AND active = 1
      `);
      
      // Search for exact domain match or partial match
      const offers = stmt.all(`%${domain}%`);
      
      return offers.map(offer => ({
        id: offer.id,
        provider: offer.provider,
        rate: offer.rate,
        description: offer.description,
        storeDomain: offer.store_domain
      }));
    } catch (error) {
      console.error('Error getting cashback offers:', error);
      throw error;
    }
  }

  // Activate cashback for a product
  activateCashback(productData) {
    const { url, productName } = productData;
    
    try {
      // Get best cashback offer for this store
      const offers = this.getCashbackOffers(url);
      if (offers.length === 0) {
        return { success: false, message: 'Nu există oferte cashback disponibile' };
      }

      const bestOffer = offers.reduce((best, current) => 
        current.rate > best.rate ? current : best
      );

      // Save activated cashback
      const stmt = db.prepare(`
        INSERT INTO user_cashback (product_url, product_name, cashback_rate, status)
        VALUES (?, ?, ?, 'activated')
      `);
      
      const result = stmt.run(url, productName, bestOffer.rate);
      
      // Update product with cashback rate
      const updateStmt = db.prepare(`
        UPDATE products SET cashback_rate = ? WHERE url = ?
      `);
      updateStmt.run(bestOffer.rate, url);
      
      return {
        success: true,
        cashbackRate: bestOffer.rate,
        provider: bestOffer.provider,
        activationId: result.lastInsertRowid
      };
    } catch (error) {
      console.error('Error activating cashback:', error);
      throw error;
    }
  }

  // Get activated cashback for user
  getUserCashback() {
    try {
      const stmt = db.prepare(`
        SELECT * FROM user_cashback 
        ORDER BY activated_at DESC
      `);
      return stmt.all();
    } catch (error) {
      console.error('Error getting user cashback:', error);
      throw error;
    }
  }

  // Update cashback offers (called periodically)
  async updateCashbackOffers() {
    try {
      // In production, you would call external APIs here
      // For now, just refresh the timestamp
      const stmt = db.prepare(`
        UPDATE cashback_offers 
        SET updated_at = CURRENT_TIMESTAMP
        WHERE active = 1
      `);
      stmt.run();
      
      return { success: true };
    } catch (error) {
      console.error('Error updating cashback offers:', error);
      throw error;
    }
  }

  // Add new cashback offer
  addCashbackOffer(offerData) {
    const { provider, store_domain, rate, description } = offerData;
    
    try {
      const stmt = db.prepare(`
        INSERT INTO cashback_offers (provider, store_domain, rate, description)
        VALUES (?, ?, ?, ?)
      `);
      
      const result = stmt.run(provider, store_domain, rate, description);
      return { success: true, id: result.lastInsertRowid };
    } catch (error) {
      console.error('Error adding cashback offer:', error);
      throw error;
    }
  }

  // Deactivate cashback offer
  deactivateOffer(id) {
    try {
      const stmt = db.prepare(`
        UPDATE cashback_offers 
        SET active = 0, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `);
      const result = stmt.run(id);
      return { success: result.changes > 0 };
    } catch (error) {
      console.error('Error deactivating offer:', error);
      throw error;
    }
  }

  // Extract domain from URL
  extractDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch (error) {
      return '';
    }
  }

  // Integrate with Rakuten API (placeholder)
  async fetchRakutenOffers() {
    // In production, implement actual API integration
    // This is a placeholder for the Rakuten Advertising API
    console.log('Fetching Rakuten offers...');
    return [];
  }

  // Integrate with other cashback APIs (placeholder)
  async fetchTopCashbackOffers() {
    // In production, implement actual API integration
    console.log('Fetching TopCashback offers...');
    return [];
  }
}

module.exports = new CashbackService();
