const db = require('./database');

class EmailQueue {
  static add(data) {
    const stmt = db.prepare(`
      INSERT INTO email_queue (shop_id, order_id, customer_email, customer_name, product_id, product_title, scheduled_for)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      data.shop_id,
      data.order_id,
      data.customer_email,
      data.customer_name || null,
      data.product_id,
      data.product_title,
      data.scheduled_for
    );
    
    return this.findById(result.lastInsertRowid);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM email_queue WHERE id = ?');
    return stmt.get(id);
  }

  static getPending() {
    const stmt = db.prepare(`
      SELECT * FROM email_queue 
      WHERE status = 'pending' AND scheduled_for <= CURRENT_TIMESTAMP
      ORDER BY scheduled_for ASC
    `);
    return stmt.all();
  }

  static markSent(id) {
    const stmt = db.prepare(`
      UPDATE email_queue 
      SET status = 'sent', sent_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(id);
  }

  static markFailed(id) {
    const stmt = db.prepare(`
      UPDATE email_queue 
      SET status = 'failed'
      WHERE id = ?
    `);
    return stmt.run(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM email_queue WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = EmailQueue;
