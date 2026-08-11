const db = require('../config/database');

class ReturnRule {
  static create(shopId, ruleData) {
    const stmt = db.prepare(`
      INSERT INTO return_rules (shop_id, rule_name, condition_type, condition_value, action)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(
      shopId,
      ruleData.name,
      ruleData.conditionType,
      ruleData.conditionValue,
      ruleData.action
    );
  }

  static findByShopId(shopId) {
    const stmt = db.prepare(`
      SELECT * FROM return_rules 
      WHERE shop_id = ? AND is_active = 1
      ORDER BY created_at DESC
    `);
    return stmt.all(shopId);
  }

  static update(id, ruleData) {
    const stmt = db.prepare(`
      UPDATE return_rules 
      SET rule_name = ?, condition_type = ?, condition_value = ?, action = ?, is_active = ?
      WHERE id = ?
    `);
    return stmt.run(
      ruleData.name,
      ruleData.conditionType,
      ruleData.conditionValue,
      ruleData.action,
      ruleData.isActive ? 1 : 0,
      id
    );
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM return_rules WHERE id = ?');
    return stmt.run(id);
  }

  static toggleActive(id) {
    const stmt = db.prepare(`
      UPDATE return_rules 
      SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END
      WHERE id = ?
    `);
    return stmt.run(id);
  }

  static evaluateRules(shopId, orderTotal) {
    const rules = this.findByShopId(shopId);
    
    for (const rule of rules) {
      let matches = false;
      
      switch (rule.condition_type) {
        case 'order_total_gte':
          matches = orderTotal >= rule.condition_value;
          break;
        case 'order_total_lte':
          matches = orderTotal <= rule.condition_value;
          break;
        case 'order_total_gt':
          matches = orderTotal > rule.condition_value;
          break;
        case 'order_total_lt':
          matches = orderTotal < rule.condition_value;
          break;
      }
      
      if (matches) {
        return rule;
      }
    }
    
    return null;
  }
}

module.exports = ReturnRule;
