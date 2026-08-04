const db = require('./database');

class SMSTemplate {
  static createDefaultTemplates(shopId) {
    const defaultTemplates = [
      {
        template_type: 'first_reminder',
        message: 'Hi {{customer_name}}, you left items in your cart! Complete your purchase: {{recovery_url}}',
        delay_hours: 1,
        is_active: 0
      },
      {
        template_type: 'final_reminder',
        message: '{{customer_name}}, last chance! Your cart expires soon: {{recovery_url}}',
        delay_hours: 72,
        is_active: 0
      }
    ];

    return Promise.all(
      defaultTemplates.map(template => this.create(shopId, template))
    );
  }

  static create(shopId, templateData) {
    return new Promise((resolve, reject) => {
      const { template_type, message, delay_hours, is_active = 0 } = templateData;
      
      db.run(
        `INSERT INTO sms_templates (shop_id, template_type, message, delay_hours, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [shopId, template_type, message, delay_hours, is_active],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  static findByShopId(shopId) {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM sms_templates WHERE shop_id = ? ORDER BY delay_hours ASC', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  static findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM sms_templates WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static update(id, templateData) {
    return new Promise((resolve, reject) => {
      const { message, delay_hours, is_active } = templateData;
      
      db.run(
        `UPDATE sms_templates 
         SET message = ?, delay_hours = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [message, delay_hours, is_active, id],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }

  static delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM sms_templates WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }
}

module.exports = SMSTemplate;
