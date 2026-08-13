const db = require('../config/database');

class Appointment {
  static create(userId, data) {
    const stmt = db.prepare(`
      INSERT INTO appointments (patient_id, user_id, appointment_date, appointment_time, notes)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(
      data.patientId,
      userId,
      data.appointmentDate,
      data.appointmentTime,
      data.notes
    );
  }

  static findById(id) {
    const stmt = db.prepare(`
      SELECT a.*, p.first_name, p.last_name, p.phone, p.email
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.id = ?
    `);
    return stmt.get(id);
  }

  static findAllByUserId(userId) {
    const stmt = db.prepare(`
      SELECT a.*, p.first_name, p.last_name, p.phone
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.user_id = ?
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
    `);
    return stmt.all(userId);
  }

  static findByDate(userId, date) {
    const stmt = db.prepare(`
      SELECT a.*, p.first_name, p.last_name, p.phone
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.user_id = ? AND a.appointment_date = ?
      ORDER BY a.appointment_time
    `);
    return stmt.all(userId, date);
  }

  static updateStatus(id, status) {
    const stmt = db.prepare(`
      UPDATE appointments 
      SET status = ?
      WHERE id = ?
    `);
    return stmt.run(status, id);
  }

  static markReminderSent(id, method) {
    const stmt = db.prepare(`
      UPDATE appointments 
      SET reminder_sent = 1
      WHERE id = ?
    `);
    stmt.run(id);

    const reminderStmt = db.prepare(`
      INSERT INTO reminders (patient_id, user_id, reminder_type, scheduled_date, sent, sent_at, method)
      SELECT patient_id, user_id, 'appointment', appointment_date, 1, CURRENT_TIMESTAMP, ?
      FROM appointments WHERE id = ?
    `);
    return reminderStmt.run(method, id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM appointments WHERE id = ?');
    return stmt.run(id);
  }

  static getUpcomingAppointments() {
    const today = new Date().toISOString().split('T')[0];
    
    const stmt = db.prepare(`
      SELECT a.*, p.first_name, p.last_name, p.phone, p.email,
             u.email as user_email, u.clinic_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON a.user_id = u.id
      WHERE a.appointment_date >= ?
        AND a.reminder_sent = 0
      ORDER BY a.appointment_date, a.appointment_time
      LIMIT 50
    `);
    
    return stmt.all(today);
  }
}

module.exports = Appointment;
