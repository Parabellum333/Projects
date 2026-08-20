require('dotenv').config();
const db = require('./init');

class RewardService {
  static createReward(shopId, name, description, pointsRequired, rewardType, 
                      discountValue = null, discountType = null, productId = null, 
                      variantId = null, usageLimit = null, expiresAt = null) {
    const stmt = db.prepare(`
      INSERT INTO rewards (shop_id, name, description, points_required, reward_type, 
                          discount_value, discount_type, product_id, variant_id, 
                          usage_limit, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    return stmt.run(shopId, name, description, pointsRequired, rewardType, 
                    discountValue, discountType, productId, variantId, usageLimit, expiresAt);
  }

  static getRewardById(rewardId) {
    const stmt = db.prepare('SELECT * FROM rewards WHERE id = ?');
    return stmt.get(rewardId);
  }

  static getAllRewards(shopId, activeOnly = true) {
    let query = 'SELECT * FROM rewards WHERE shop_id = ?';
    if (activeOnly) {
      query += ' AND active = 1';
    }
    query += ' ORDER BY points_required ASC';
    
    const stmt = db.prepare(query);
    return stmt.all(shopId);
  }

  static updateReward(rewardId, updates) {
    const allowedFields = ['name', 'description', 'points_required', 'reward_type', 
                          'discount_value', 'discount_type', 'usage_limit', 'active', 'expires_at'];
    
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
    values.push(rewardId);
    
    const stmt = db.prepare(`UPDATE rewards SET ${setClauses.join(', ')} WHERE id = ?`);
    return stmt.run(...values);
  }

  static deleteReward(rewardId) {
    const stmt = db.prepare('DELETE FROM rewards WHERE id = ?');
    return stmt.run(rewardId);
  }

  static redeemReward(customerId, shopId, rewardId) {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId);
    const reward = this.getRewardById(rewardId);
    
    if (!customer || !reward) {
      return { success: false, error: 'Customer or reward not found' };
    }
    
    if (customer.shop_id !== shopId) {
      return { success: false, error: 'Customer does not belong to this shop' };
    }
    
    if (customer.total_points < reward.points_required) {
      return { success: false, error: 'Insufficient points' };
    }
    
    if (reward.usage_limit && reward.times_used >= reward.usage_limit) {
      return { success: false, error: 'Reward usage limit reached' };
    }
    
    // Generate discount code
    const code = this.generateDiscountCode(reward.name);
    
    // Calculate expiry (30 days from now by default)
    const expiresAt = reward.expires_at || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    // Create customer reward record
    const insertStmt = db.prepare(`
      INSERT INTO customer_rewards (customer_id, reward_id, shop_id, code, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = insertStmt.run(customerId, rewardId, shopId, code, expiresAt);
    
    // Update reward usage count
    db.prepare('UPDATE rewards SET times_used = times_used + 1 WHERE id = ?').run(rewardId);
    
    // Deduct points from customer
    db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description)
      VALUES (?, ?, ?, 'redeem', 'redemption', ?)
    `).run(customerId, shopId, reward.points_required, `Redeemed: ${reward.name}`);
    
    return {
      success: true,
      rewardId: result.lastInsertRowid,
      code: code,
      expiresAt: expiresAt
    };
  }

  static generateDiscountCode(rewardName) {
    const prefix = rewardName.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, '');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${random}`;
  }

  static getCustomerRewards(customerId, shopId) {
    const stmt = db.prepare(`
      SELECT cr.*, r.name as reward_name, r.reward_type, r.points_required
      FROM customer_rewards cr
      JOIN rewards r ON cr.reward_id = r.id
      WHERE cr.customer_id = ? AND cr.shop_id = ?
      ORDER BY cr.created_at DESC
    `);
    return stmt.all(customerId, shopId);
  }

  static useRewardCode(code, customerId) {
    const customerReward = db.prepare(`
      SELECT * FROM customer_rewards WHERE code = ? AND customer_id = ?
    `).get(code, customerId);
    
    if (!customerReward) {
      return { success: false, error: 'Invalid code' };
    }
    
    if (customerReward.status !== 'pending') {
      return { success: false, error: 'Code already used or expired' };
    }
    
    const now = new Date();
    if (customerReward.expires_at && new Date(customerReward.expires_at) < now) {
      return { success: false, error: 'Code has expired' };
    }
    
    // Mark as used
    db.prepare(`
      UPDATE customer_rewards 
      SET status = 'used', used_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(customerReward.id);
    
    return {
      success: true,
      reward: customerReward
    };
  }

  static getActiveCustomerRewards(customerId, shopId) {
    const stmt = db.prepare(`
      SELECT cr.*, r.name as reward_name, r.reward_type, r.points_required, r.discount_value, r.discount_type
      FROM customer_rewards cr
      JOIN rewards r ON cr.reward_id = r.id
      WHERE cr.customer_id = ? AND cr.shop_id = ? AND cr.status = 'pending'
      AND (cr.expires_at IS NULL OR cr.expires_at > datetime('now'))
      ORDER BY cr.expires_at ASC
    `);
    return stmt.all(customerId, shopId);
  }
}

module.exports = RewardService;
