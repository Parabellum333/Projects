const db = require('../config/database');

class EmailTemplate {
  static async create(templateData) {
    return new Promise((resolve, reject) => {
      const { shop_id, template_name, subject, body, delay_hours, enabled } = templateData;

      db.run(
        `INSERT INTO email_templates (shop_id, template_name, subject, body, delay_hours, enabled)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [shop_id, template_name, subject, body, delay_hours, enabled ? 1 : 0],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  static async findByShopId(shopId) {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM email_templates WHERE shop_id = ? ORDER BY delay_hours ASC', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM email_templates WHERE id = ?', [id], (err, row) => {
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

      const query = `UPDATE email_templates SET ${fields.join(', ')} WHERE id = ?`;

      db.run(query, values, function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }

  static async delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM email_templates WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }

  static async initializeDefaultTemplates(shopId) {
    const defaultTemplates = [
      {
        template_name: 'Email 1 - 1 Hour',
        subject: 'Ai uitat ceva în coș? 👀',
        body: `
          <p>Bună {{customer_name}},</p>
          <p>Am observat că ai lăsat câteva produse interesante în coșul tău. Nu-ți face griji, le-am păstrat pentru tine!</p>
          <p><strong>Produsele tale:</strong></p>
          <div>{{cart_items}}</div>
          <p><strong>Total: {{total_price}} {{currency}}</strong></p>
          <p>Completează comanda acum înainte ca produsele să se epuizeze:</p>
          <p><a href="{{recovery_url}}" style="background-color: #4CAF50; color: white; padding: 14px 20px; text-decoration: none; border-radius: 4px;">Finalizează Comanda</a></p>
          <p>Dacă ai întrebări, suntem aici să te ajutăm!</p>
          <p>Cu drag,<br>Echipa {{shop_name}}</p>
        `,
        delay_hours: 1,
        enabled: true
      },
      {
        template_name: 'Email 2 - 24 Hours',
        subject: 'Coșul tău te așteaptă! 🛒',
        body: `
          <p>Bună {{customer_name}},</p>
          <p>Încă mai ai produse în coșul tău de cumpărături. Acestea sunt foarte populare și s-ar putea să se epuizeze curând!</p>
          <p><strong>Rezumatul coșului:</strong></p>
          <div>{{cart_items}}</div>
          <p><strong>Valoare totală: {{total_price}} {{currency}}</strong></p>
          <p>Profita de ocazie și finalizează comanda:</p>
          <p><a href="{{recovery_url}}" style="background-color: #FF9800; color: white; padding: 14px 20px; text-decoration: none; border-radius: 4px;">Cumpără Acum</a></p>
          <p>Livrare rapidă și retururi ușoare!</p>
          <p>Cu drag,<br>Echipa {{shop_name}}</p>
        `,
        delay_hours: 24,
        enabled: true
      },
      {
        template_name: 'Email 3 - 72 Hours',
        subject: 'Ultima șansă pentru produsele tale! ⏰',
        body: `
          <p>Bună {{customer_name}},</p>
          <p>Aceasta este ultima noastră încercare de a-ți aminti despre produsele din coș. După aceasta, coșul va fi golit automat.</p>
          <p><strong>Ultimele produse disponibile:</strong></p>
          <div>{{cart_items}}</div>
          <p><strong>Total: {{total_price}} {{currency}}</strong></p>
          <p>Nu pierde această oportunitate:</p>
          <p><a href="{{recovery_url}}" style="background-color: #f44336; color: white; padding: 14px 20px; text-decoration: none; border-radius: 4px;">Finalizează Comanda Acum</a></p>
          <p>Ofertă specială: Folosește codul <strong>COMPLETA10</strong> pentru 10% reducere!</p>
          <p>Cu drag,<br>Echipa {{shop_name}}</p>
        `,
        delay_hours: 72,
        enabled: true
      }
    ];

    for (const template of defaultTemplates) {
      await this.create({ ...template, shop_id: shopId });
    }
  }
}

module.exports = EmailTemplate;
