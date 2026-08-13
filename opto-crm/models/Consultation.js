const db = require('../config/database');

class Consultation {
  static create(userId, data) {
    const stmt = db.prepare(`
      INSERT INTO consultations (
        patient_id, user_id, consultation_date,
        visual_acuity_od, visual_acuity_os,
        sphere_od, sphere_os,
        cylinder_od, cylinder_os,
        axis_od, axis_os,
        pupillary_distance, diagnosis, recommendations, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      data.patientId,
      userId,
      data.consultationDate,
      data.visualAcuityOd,
      data.visualAcuityOs,
      data.sphereOd,
      data.sphereOs,
      data.cylinderOd,
      data.cylinderOs,
      data.axisOd,
      data.axisOs,
      data.pupillaryDistance,
      data.diagnosis,
      data.recommendations,
      data.notes
    );
  }

  static findById(id) {
    const stmt = db.prepare(`
      SELECT c.*, p.first_name, p.last_name, p.phone, p.email
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      WHERE c.id = ?
    `);
    return stmt.get(id);
  }

  static findAllByPatientId(patientId) {
    const stmt = db.prepare(`
      SELECT * FROM consultations 
      WHERE patient_id = ? 
      ORDER BY consultation_date DESC
    `);
    return stmt.all(patientId);
  }

  static findAllByUserId(userId) {
    const stmt = db.prepare(`
      SELECT c.*, p.first_name, p.last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      WHERE c.user_id = ?
      ORDER BY c.consultation_date DESC
    `);
    return stmt.all(userId);
  }

  static update(id, data) {
    const stmt = db.prepare(`
      UPDATE consultations 
      SET visual_acuity_od = ?, visual_acuity_os = ?,
          sphere_od = ?, sphere_os = ?,
          cylinder_od = ?, cylinder_os = ?,
          axis_od = ?, axis_os = ?,
          pupillary_distance = ?, diagnosis = ?, 
          recommendations = ?, notes = ?
      WHERE id = ?
    `);
    return stmt.run(
      data.visualAcuityOd,
      data.visualAcuityOs,
      data.sphereOd,
      data.sphereOs,
      data.cylinderOd,
      data.cylinderOs,
      data.axisOd,
      data.axisOs,
      data.pupillaryDistance,
      data.diagnosis,
      data.recommendations,
      data.notes,
      id
    );
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM consultations WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = Consultation;
