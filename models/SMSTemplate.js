const db = require('../config/database');

class SMSTemplate {
  static async create(templateData) {
    return new Promise((resolve, reject) => {
      const { shop_id, template_name, body, delay_hours, enabled } = templateData;

      db.run(
        `INSERT INTO sms_templates (shop_id, template_name, body, delay_hours, enabled)
         VALUES (?, ?, ?, ?, ?)`,
        [shop_id, template_name, body, delay_hours, enabled ? 1 : 0],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  static async findByShopId(shopId) {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM sms_templates WHERE shop_id = ? ORDER BY delay_hours ASC', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM sms_templates WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static async update(id, updates) {
    return new Promise((resolve, reject) => {
      const fields = [];
      const values = [];

      for (const [key, value] of Object.entries(updates)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }

      fields.push('updated_at = CURRENT_TIMESTAMP');
      values.push(id);

      const query = `UPDATE sms_templates SET ${fields.join(', ')} WHERE id = ?`;

      db.run(query, values, function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }

  static async delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM sms_templates WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }

  static async initializeDefaultTemplates(shopId) {
    const defaultTemplate = {
      template_name: 'SMS Recovery - 2 Hours',
      body: `Bună {{customer_name}}! Ai uitat produse în coș la {{shop_name}}. Valoare: {{total_price}} {{currency}}. Completează comanda: {{recovery_url}}`,
      delay_hours: 2,
      enabled: true
    };

    await this.create({ ...defaultTemplate, shop_id: shopId });
  }
}

module.exports = SMSTemplate;
