const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');

// Listă programări
router.get('/', (req, res) => {
  try {
    const appointments = Appointment.findAllByUserId(req.session.userId);
    res.render('appointments/index', { appointments });
  } catch (error) {
    console.error('Eroare la preluarea programărilor:', error);
    res.status(500).send('Eroare');
  }
});

// Formular adăugare programare
router.get('/new', (req, res) => {
  try {
    const patients = Patient.findAllByUserId(req.session.userId);
    res.render('appointments/form', { 
      appointment: null, 
      patients,
      action: '/appointments' 
    });
  } catch (error) {
    console.error('Eroare:', error);
    res.status(500).send('Eroare');
  }
});

// Adăugare programare
router.post('/', (req, res) => {
  try {
    const data = req.body;

    if (!data.patientId || !data.appointmentDate || !data.appointmentTime) {
      const patients = Patient.findAllByUserId(req.session.userId);
      return res.render('appointments/form', { 
        appointment: data, 
        patients,
        action: '/appointments',
        error: 'Pacientul, data și ora sunt obligatorii' 
      });
    }

    const result = Appointment.create(req.session.userId, {
      patientId: data.patientId,
      appointmentDate: data.appointmentDate,
      appointmentTime: data.appointmentTime,
      notes: data.notes
    });

    res.redirect('/appointments');
  } catch (error) {
    console.error('Eroare la adăugarea programării:', error);
    const patients = Patient.findAllByUserId(req.session.userId);
    res.render('appointments/form', { 
      appointment: req.body, 
      patients,
      action: '/appointments',
      error: 'A apărut o eroare' 
    });
  }
});

// Vizualizare detaliu programare
router.get('/:id', (req, res) => {
  try {
    const appointment = Appointment.findById(req.params.id);
    
    if (!appointment || appointment.user_id !== req.session.userId) {
      return res.status(404).send('Programarea nu a fost găsită');
    }

    res.render('appointments/show', { appointment });
  } catch (error) {
    console.error('Eroare:', error);
    res.status(500).send('Eroare');
  }
});

// Actualizare status programare
router.put('/:id/status', (req, res) => {
  try {
    const appointment = Appointment.findById(req.params.id);
    
    if (!appointment || appointment.user_id !== req.session.userId) {
      return res.status(404).send('Programarea nu a fost găsită');
    }

    const { status } = req.body;
    Appointment.updateStatus(req.params.id, status);

    res.redirect('/appointments');
  } catch (error) {
    console.error('Eroare:', error);
    res.status(500).send('Eroare');
  }
});

// Trimitere reminder pentru programare
router.post('/:id/reminder', async (req, res) => {
  try {
    const appointment = Appointment.findById(req.params.id);
    
    if (!appointment || appointment.user_id !== req.session.userId) {
      return res.status(404).send('Programarea nu a fost găsită');
    }

    const NotificationService = require('../services/NotificationService');
    const patient = Patient.findById(appointment.patient_id);
    
    const results = await NotificationService.sendAppointmentReminder(
      patient,
      appointment,
      req.session.clinicName
    );

    // Marchează reminder-ul ca trimis
    Appointment.markReminderSent(req.params.id, 'manual');

    res.redirect('/appointments');
  } catch (error) {
    console.error('Eroare la trimiterea reminder-ului:', error);
    res.status(500).send('Eroare la trimiterea reminder-ului');
  }
});

// Ștergere programare
router.delete('/:id', (req, res) => {
  try {
    const appointment = Appointment.findById(req.params.id);
    
    if (!appointment || appointment.user_id !== req.session.userId) {
      return res.status(404).send('Programarea nu a fost găsită');
    }

    Appointment.delete(req.params.id);
    res.redirect('/appointments');
  } catch (error) {
    console.error('Eroare:', error);
    res.status(500).send('Eroare');
  }
});

module.exports = router;
