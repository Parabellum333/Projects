const express = require('express');
const router = express.Router();
const { CronJob } = require('cron');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const NotificationService = require('../services/NotificationService');

// Job cron pentru trimiterea automată a reminder-elor
let reminderJob = null;

function startReminderJobs() {
  // Rulează în fiecare zi la ora 9:00 AM
  reminderJob = new CronJob('0 9 * * *', async () => {
    console.log('Rulează job-ul de reminder-uri...');

    try {
      // Trimite reminder-e pentru programările din următoarele 24 de ore
      const upcomingAppointments = Appointment.getUpcomingAppointments();

      for (const appointment of upcomingAppointments) {
        const results = await NotificationService.sendAppointmentReminder(
          appointment,
          appointment,
          appointment.clinic_name
        );

        if (results.email?.success || results.sms?.success) {
          Appointment.markReminderSent(appointment.id, 'automatic');
          console.log(`Reminder trimis pentru programarea #${appointment.id}`);
        }
      }

      // Trimite reminder-e la 6 luni pentru pacienții care au avut consultații
      const sixMonthPatients = Patient.getUpcomingReminders();

      for (const patient of sixMonthPatients) {
        const results = await NotificationService.sendSixMonthReminder(
          patient,
          patient.last_consultation,
          patient.clinic_name
        );

        console.log(`Reminder 6 luni trimis pentru pacientul #${patient.id}`);
      }
    } catch (error) {
      console.error('Eroare la rularea job-ului de reminder-uri:', error);
    }
  });

  reminderJob.start();
  console.log('Job-ul de reminder-uri a fost pornit.');
}

function stopReminderJobs() {
  if (reminderJob) {
    reminderJob.stop();
    console.log('Job-ul de reminder-uri a fost oprit.');
  }
}

module.exports = { router, startReminderJobs, stopReminderJobs };
