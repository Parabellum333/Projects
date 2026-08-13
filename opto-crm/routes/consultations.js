const express = require('express');
const router = express.Router();
const Consultation = require('../models/Consultation');
const Patient = require('../models/Patient');

// Listă consultații
router.get('/', (req, res) => {
  try {
    const consultations = Consultation.findAllByUserId(req.session.userId);
    res.render('consultations/index', { consultations });
  } catch (error) {
    console.error('Eroare la preluarea consultațiilor:', error);
    res.status(500).send('Eroare la încărcarea consultațiilor');
  }
});

// Formular adăugare consultație
router.get('/new', (req, res) => {
  try {
    const patients = Patient.findAllByUserId(req.session.userId);
    res.render('consultations/form', { 
      consultation: null, 
      patients,
      action: '/consultations' 
    });
  } catch (error) {
    console.error('Eroare:', error);
    res.status(500).send('Eroare');
  }
});

// Adăugare consultație
router.post('/', (req, res) => {
  try {
    const data = req.body;

    if (!data.patientId || !data.consultationDate) {
      const patients = Patient.findAllByUserId(req.session.userId);
      return res.render('consultations/form', { 
        consultation: data, 
        patients,
        action: '/consultations',
        error: 'Pacientul și data consultației sunt obligatorii' 
      });
    }

    const result = Consultation.create(req.session.userId, {
      patientId: data.patientId,
      consultationDate: data.consultationDate,
      visualAcuityOd: data.visualAcuityOd,
      visualAcuityOs: data.visualAcuityOs,
      sphereOd: data.sphereOd,
      sphereOs: data.sphereOs,
      cylinderOd: data.cylinderOd,
      cylinderOs: data.cylinderOs,
      axisOd: data.axisOd,
      axisOs: data.axisOs,
      pupillaryDistance: data.pupillaryDistance,
      diagnosis: data.diagnosis,
      recommendations: data.recommendations,
      notes: data.notes
    });

    // Redirecționează către pagina pacientului
    const patient = Patient.findById(data.patientId);
    res.redirect(`/patients/${data.patientId}`);
  } catch (error) {
    console.error('Eroare la adăugarea consultației:', error);
    const patients = Patient.findAllByUserId(req.session.userId);
    res.render('consultations/form', { 
      consultation: req.body, 
      patients,
      action: '/consultations',
      error: 'A apărut o eroare la salvarea consultației' 
    });
  }
});

// Vizualizare detaliu consultație
router.get('/:id', (req, res) => {
  try {
    const consultation = Consultation.findById(req.params.id);
    
    if (!consultation || consultation.user_id !== req.session.userId) {
      return res.status(404).send('Consultația nu a fost găsită');
    }

    res.render('consultations/show', { consultation });
  } catch (error) {
    console.error('Eroare la vizualizarea consultației:', error);
    res.status(500).send('Eroare');
  }
});

// Editare consultație
router.get('/:id/edit', (req, res) => {
  try {
    const consultation = Consultation.findById(req.params.id);
    
    if (!consultation || consultation.user_id !== req.session.userId) {
      return res.status(404).send('Consultația nu a fost găsită');
    }

    const patients = Patient.findAllByUserId(req.session.userId);
    res.render('consultations/form', { 
      consultation, 
      patients,
      action: `/consultations/${consultation.id}?_method=PUT` 
    });
  } catch (error) {
    console.error('Eroare:', error);
    res.status(500).send('Eroare');
  }
});

// Actualizare consultație
router.put('/:id', (req, res) => {
  try {
    const consultation = Consultation.findById(req.params.id);
    
    if (!consultation || consultation.user_id !== req.session.userId) {
      return res.status(404).send('Consultația nu a fost găsită');
    }

    const data = req.body;

    Consultation.update(req.params.id, {
      visualAcuityOd: data.visualAcuityOd,
      visualAcuityOs: data.visualAcuityOs,
      sphereOd: data.sphereOd,
      sphereOs: data.sphereOs,
      cylinderOd: data.cylinderOd,
      cylinderOs: data.cylinderOs,
      axisOd: data.axisOd,
      axisOs: data.axisOs,
      pupillaryDistance: data.pupillaryDistance,
      diagnosis: data.diagnosis,
      recommendations: data.recommendations,
      notes: data.notes
    });

    res.redirect(`/consultations/${req.params.id}`);
  } catch (error) {
    console.error('Eroare la actualizarea consultației:', error);
    res.status(500).send('Eroare');
  }
});

// Ștergere consultație
router.delete('/:id', (req, res) => {
  try {
    const consultation = Consultation.findById(req.params.id);
    
    if (!consultation || consultation.user_id !== req.session.userId) {
      return res.status(404).send('Consultația nu a fost găsită');
    }

    const patientId = consultation.patient_id;
    Consultation.delete(req.params.id);
    
    res.redirect(`/patients/${patientId}`);
  } catch (error) {
    console.error('Eroare la ștergerea consultației:', error);
    res.status(500).send('Eroare');
  }
});

// Imprimare rețetă
router.get('/:id/print', (req, res) => {
  try {
    const consultation = Consultation.findById(req.params.id);
    
    if (!consultation || consultation.user_id !== req.session.userId) {
      return res.status(404).send('Consultația nu a fost găsită');
    }

    res.render('consultations/print', { consultation });
  } catch (error) {
    console.error('Eroare:', error);
    res.status(500).send('Eroare');
  }
});

module.exports = router;
