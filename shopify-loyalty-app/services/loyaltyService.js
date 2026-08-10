require('dotenv').config();
const db = require('./init');

class LoyaltyService {
  static getSettings(shopId) {
    const stmt = db.prepare('SELECT * FROM loyalty_settings WHERE shop_id = ?');
    return stmt.get(shopId);
  }

  static updateSettings(shopId, updates) {
    const allowedFields = ['points_per_dollar', 'points_for_review', 'points_for_referral',
                          'points_for_birthday', 'points_for_social_follow', 
                          'min_points_for_reward', 'currency_name', 'active'];
    
    const setClauses = [];
    const values = [];
    
    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (setClauses.length === 0) return null;
    
    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    values.push(shopId);
    
    const stmt = db.prepare(`UPDATE loyalty_settings SET ${setClauses.join(', ')} WHERE shop_id = ?`);
    return stmt.run(...values);
  }

  static calculatePointsForOrder(orderTotal) {
    // This will be called with actual implementation from settings
    return orderTotal; // Default: 1 point per dollar
  }

  static awardPointsForPurchase(customerId, shopId, orderTotal, orderId) {
    const settings = this.getSettings(shopId);
    if (!settings || !settings.active) return null;

    const points = Math.floor(orderTotal * settings.points_per_dollar);
    
    if (points > 0) {
      return db.prepare(`
        INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description, order_id)
        VALUES (?, ?, ?, 'earn', 'purchase', ?, ?)
      `).run(customerId, shopId, points, `Purchase order #${orderId}`, orderId);
    }
    
    return null;
  }

  static awardPointsForReview(customerId, shopId, reviewId) {
    const settings = this.getSettings(shopId);
    if (!settings || !settings.active) return null;

    // Check if customer already got points for a review recently
    const existingReview = db.prepare(`
      SELECT * FROM points_transactions 
      WHERE customer_id = ? AND source = 'review' 
      ORDER BY created_at DESC LIMIT 1
    `).get(customerId);

    // Prevent duplicate reviews within 24 hours
    if (existingReview) {
      const lastReviewDate = new Date(existingReview.created_at);
      const now = new Date();
      const hoursDiff = (now - lastReviewDate) / (1000 * 60 * 60);
      if (hoursDiff < 24) {
        return { success: false, error: 'Review points already awarded in last 24 hours' };
      }
    }

    return db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description, metadata)
      VALUES (?, ?, ?, 'earn', 'review', 'Product review', ?)
    `).run(customerId, shopId, settings.points_for_review, JSON.stringify({ review_id: reviewId }));
  }

  static awardPointsForReferral(referrerCustomerId, shopId) {
    const settings = this.getSettings(shopId);
    if (!settings || !settings.active) return null;

    return db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description)
      VALUES (?, ?, ?, 'earn', 'referral', 'Successful referral')
    `).run(referrerCustomerId, shopId, settings.points_for_referral);
  }

  static awardPointsForBirthday(customerId, shopId) {
    const settings = this.getSettings(shopId);
    if (!settings || !settings.active) return null;

    // Check if birthday points already awarded this year
    const existingBirthday = db.prepare(`
      SELECT * FROM points_transactions 
      WHERE customer_id = ? AND source = 'birthday' 
      AND strftime('%Y', created_at) = strftime('%Y', 'now')
    `).get(customerId);

    if (existingBirthday) {
      return { success: false, error: 'Birthday points already awarded this year' };
    }

    return db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description)
      VALUES (?, ?, ?, 'earn', 'birthday', 'Birthday bonus!')
    `).run(customerId, shopId, settings.points_for_birthday);
  }

  static awardPointsForSocialFollow(customerId, shopId, platform) {
    const settings = this.getSettings(shopId);
    if (!settings || !settings.active) return null;

    // Check if already followed
    const existingFollow = db.prepare(`
      SELECT * FROM points_transactions 
      WHERE customer_id = ? AND source = 'social' AND metadata LIKE ?
    `).get(customerId, `%${platform}%`);

    if (existingFollow) {
      return { success: false, error: 'Already received points for following on this platform' };
    }

    return db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description, metadata)
      VALUES (?, ?, ?, 'earn', 'social', ?, ?)
    `).run(customerId, shopId, settings.points_for_social_follow, 
           `Followed on ${platform}`, JSON.stringify({ platform }));
  }

  static awardSignupBonus(customerId, shopId) {
    const settings = this.getSettings(shopId);
    if (!settings || !settings.active) return null;

    // Check if already got signup bonus
    const existingSignup = db.prepare(`
      SELECT * FROM points_transactions 
      WHERE customer_id = ? AND source = 'signup'
    `).get(customerId);

    if (existingSignup) {
      return { success: false, error: 'Signup bonus already awarded' };
    }

    // Default 50 points for signup
    return db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description)
      VALUES (?, ?, 50, 'earn', 'signup', 'Welcome bonus!')
    `).run(customerId, shopId);
  }

  static adjustPoints(customerId, shopId, points, reason) {
    const type = points >= 0 ? 'earn' : 'redeem';
    
    return db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description)
      VALUES (?, ?, ?, ?, 'admin', ?)
    `).run(customerId, shopId, Math.abs(points), type, reason);
  }

  static getPointsSummary(shopId) {
    const stats = db.prepare(`
      SELECT 
        COUNT(DISTINCT c.id) as total_customers,
        SUM(c.total_points) as total_outstanding_points,
        SUM(c.lifetime_points) as total_lifetime_points,
        SUM(CASE WHEN pt.type = 'earn' THEN pt.points ELSE 0 END) as total_earned,
        SUM(CASE WHEN pt.type = 'redeem' THEN pt.points ELSE 0 END) as total_redeemed
      FROM customers c
      LEFT JOIN points_transactions pt ON c.id = pt.customer_id
      WHERE c.shop_id = ?
    `).get(shopId);

    return stats;
  }

  static getPointsActivity(shopId, days = 30) {
    const stmt = db.prepare(`
      SELECT 
        date(created_at) as date,
        SUM(CASE WHEN type = 'earn' THEN points ELSE 0 END) as earned,
        SUM(CASE WHEN type = 'redeem' THEN points ELSE 0 END) as redeemed,
        COUNT(*) as transaction_count
      FROM points_transactions
      WHERE shop_id = ? AND created_at >= date('now', ?)
      GROUP BY date(created_at)
      ORDER BY date DESC
    `);
    
    return stmt.all(shopId, `-${days} days`);
  }
}

module.exports = LoyaltyService;
