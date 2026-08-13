const express = require('express');
const router = express.Router();
const db = require('../config/database');
const User = require('../models/User');

// Dashboard principal
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;

    // Statistici generale
    const totalPatients = db.prepare('SELECT COUNT(*) as count FROM patients WHERE user_id = ?').get(userId).count;
    
    const totalConsultations = db.prepare('SELECT COUNT(*) as count FROM consultations WHERE user_id = ?').get(userId).count;
    
    const totalAppointments = db.prepare('SELECT COUNT(*) as count FROM appointments WHERE user_id = ?').get(userId).count;
    
    const upcomingAppointments = db.prepare(`
      SELECT COUNT(*) as count 
      FROM appointments 
      WHERE user_id = ? AND appointment_date >= date('now') AND status = 'scheduled'
    `).get(userId).count;

    // Programări lunare (luna curentă)
    const monthlyAppointments = db.prepare(`
      SELECT COUNT(*) as count 
      FROM appointments 
      WHERE user_id = ? 
        AND strftime('%Y-%m', appointment_date) = strftime('%Y-%m', 'now')
    `).get(userId).count;

    // Ultimele 5 consultații
    const recentConsultations = db.prepare(`
      SELECT c.*, p.first_name, p.last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      WHERE c.user_id = ?
      ORDER BY c.consultation_date DESC
      LIMIT 5
    `).all(userId);

    // Ultimele 5 programări
    const recentAppointments = db.prepare(`
      SELECT a.*, p.first_name, p.last_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.user_id = ?
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT 5
    `).all(userId);

    // Pacienți cu reminder la 6 luni
    const sixMonthReminders = db.prepare(`
      SELECT p.*, MAX(c.consultation_date) as last_consultation
      FROM patients p
      LEFT JOIN consultations c ON p.id = c.patient_id
      WHERE p.user_id = ?
      GROUP BY p.id
      HAVING MAX(c.consultation_date) IS NOT NULL
        AND DATE(MAX(c.consultation_date)) <= DATE('now', '-180 days')
        AND DATE(MAX(c.consultation_date)) >= DATE('now', '-200 days')
      ORDER BY last_consultation DESC
      LIMIT 10
    `).all(userId);

    res.render('dashboard', {
      stats: {
        totalPatients,
        totalConsultations,
        totalAppointments,
        upcomingAppointments,
        monthlyAppointments
      },
      recentConsultations,
      recentAppointments,
      sixMonthReminders
    });
  } catch (error) {
    console.error('Eroare la încărcarea dashboard-ului:', error);
    res.status(500).send('Eroare');
  }
});

module.exports = router;
