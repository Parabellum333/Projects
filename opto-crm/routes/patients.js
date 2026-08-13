const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');

// Listă pacienți
router.get('/', (req, res) => {
  try {
    const patients = Patient.findAllByUserId(req.session.userId);
    res.render('patients/index', { patients });
  } catch (error) {
    console.error('Eroare la preluarea pacienților:', error);
    res.status(500).send('Eroare la încărcarea pacienților');
  }
});

// Căutare pacienți
router.get('/search', (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.redirect('/patients');
    }

    const patients = Patient.search(req.session.userId, q.trim());
    res.render('patients/index', { patients, searchQuery: q });
  } catch (error) {
    console.error('Eroare la căutarea pacienților:', error);
    res.status(500).send('Eroare la căutarea pacienților');
  }
});

// Formular adăugare pacient
router.get('/new', (req, res) => {
  res.render('patients/form', { patient: null, action: '/patients' });
});

// Adăugare pacient
router.post('/', (req, res) => {
  try {
    const { firstName, lastName, phone, email, dateOfBirth, address, notes } = req.body;

    if (!firstName || !lastName) {
      return res.render('patients/form', { 
        patient: req.body, 
        action: '/patients',
        error: 'Numele și prenumele sunt obligatorii' 
      });
    }

    const result = Patient.create(req.session.userId, {
      firstName,
      lastName,
      phone,
      email,
      dateOfBirth,
      address,
      notes
    });

    res.redirect('/patients');
  } catch (error) {
    console.error('Eroare la adăugarea pacientului:', error);
    res.render('patients/form', { 
      patient: req.body, 
      action: '/patients',
      error: 'A apărut o eroare la salvarea pacientului' 
    });
  }
});

// Vizualizare detaliu pacient
router.get('/:id', (req, res) => {
  try {
    const patient = Patient.findById(req.params.id);
    
    if (!patient || patient.user_id !== req.session.userId) {
      return res.status(404).send('Pacientul nu a fost găsit');
    }

    // Preluăm consultațiile pacientului
    const Consultation = require('../models/Consultation');
    const consultations = Consultation.findAllByPatientId(patient.id);

    // Preluăm programările pacientului
    const Appointment = require('../models/Appointment');
    const appointments = Appointment.findAllByUserId(req.session.userId)
      .filter(a => a.patient_id === patient.id);

    res.render('patients/show', { patient, consultations, appointments });
  } catch (error) {
    console.error('Eroare la vizualizarea pacientului:', error);
    res.status(500).send('Eroare la încărcarea detaliilor');
  }
});

// Formular editare pacient
router.get('/:id/edit', (req, res) => {
  try {
    const patient = Patient.findById(req.params.id);
    
    if (!patient || patient.user_id !== req.session.userId) {
      return res.status(404).send('Pacientul nu a fost găsit');
    }

    res.render('patients/form', { patient, action: `/patients/${patient.id}?_method=PUT` });
  } catch (error) {
    console.error('Eroare la încărcarea formularului de editare:', error);
    res.status(500).send('Eroare');
  }
});

// Editare pacient
router.put('/:id', (req, res) => {
  try {
    const patient = Patient.findById(req.params.id);
    
    if (!patient || patient.user_id !== req.session.userId) {
      return res.status(404).send('Pacientul nu a fost găsit');
    }

    const { firstName, lastName, phone, email, dateOfBirth, address, notes } = req.body;

    Patient.update(req.params.id, {
      firstName,
      lastName,
      phone,
      email,
      dateOfBirth,
      address,
      notes
    });

    res.redirect(`/patients/${req.params.id}`);
  } catch (error) {
    console.error('Eroare la editarea pacientului:', error);
    res.status(500).send('Eroare la actualizarea pacientului');
  }
});

// Ștergere pacient
router.delete('/:id', (req, res) => {
  try {
    const patient = Patient.findById(req.params.id);
    
    if (!patient || patient.user_id !== req.session.userId) {
      return res.status(404).send('Pacientul nu a fost găsit');
    }

    Patient.delete(req.params.id);
    res.redirect('/patients');
  } catch (error) {
    console.error('Eroare la ștergerea pacientului:', error);
    res.status(500).send('Eroare la ștergerea pacientului');
  }
});

module.exports = router;
