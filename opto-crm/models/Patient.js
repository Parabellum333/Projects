const db = require('../config/database');

class Patient {
  static create(userId, data) {
    const stmt = db.prepare(`
      INSERT INTO patients (user_id, first_name, last_name, phone, email, date_of_birth, address, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      data.firstName,
      data.lastName,
      data.phone,
      data.email,
      data.dateOfBirth,
      data.address,
      data.notes
    );
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM patients WHERE id = ?');
    return stmt.get(id);
  }

  static findAllByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM patients WHERE user_id = ? ORDER BY last_name, first_name');
    return stmt.all(userId);
  }

  static search(userId, query) {
    const searchTerm = `%${query}%`;
    const stmt = db.prepare(`
      SELECT * FROM patients 
      WHERE user_id = ? 
        AND (first_name LIKE ? OR last_name LIKE ? OR phone LIKE ? OR email LIKE ?)
      ORDER BY last_name, first_name
    `);
    return stmt.all(userId, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  static update(id, data) {
    const stmt = db.prepare(`
      UPDATE patients 
      SET first_name = ?, last_name = ?, phone = ?, email = ?, 
          date_of_birth = ?, address = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(
      data.firstName,
      data.lastName,
      data.phone,
      data.email,
      data.dateOfBirth,
      data.address,
      data.notes,
      id
    );
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM patients WHERE id = ?');
    return stmt.run(id);
  }

  static getUpcomingReminders() {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const stmt = db.prepare(`
      SELECT p.*, u.email as user_email, u.clinic_name,
             MAX(c.consultation_date) as last_consultation
      FROM patients p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN consultations c ON p.id = c.patient_id
      WHERE c.consultation_date >= ?
      GROUP BY p.id
      HAVING DATE(MAX(c.consultation_date)) <= DATE('now', '+7 days')
    `);

    return stmt.all(sixMonthsAgo.toISOString().split('T')[0]);
  }
}

module.exports = Patient;
