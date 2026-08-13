const nodemailer = require('nodemailer');
const twilio = require('twilio');

class NotificationService {
  constructor() {
    // Configurare Nodemailer
    this.emailTransporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Configurare Twilio
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );
    } else {
      console.log('Twilio nu este configurat. SMS-urile vor fi simulate.');
      this.twilioClient = null;
    }
  }

  async sendEmail(to, subject, body) {
    try {
      const info = await this.emailTransporter.sendMail({
        from: `"OptoCRM" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html: body,
      });

      console.log(`Email trimis: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Eroare la trimiterea email:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendSMS(to, message) {
    if (!this.twilioClient) {
      // Simulare SMS în development
      console.log(`[SMS SIMULAT] Către: ${to}, Mesaj: ${message}`);
      return { success: true, simulated: true };
    }

    try {
      const sms = await this.twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to,
      });

      console.log(`SMS trimis: ${sms.sid}`);
      return { success: true, sid: sms.sid };
    } catch (error) {
      console.error('Eroare la trimiterea SMS:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendAppointmentReminder(patient, appointment, clinicName) {
    const date = new Date(appointment.appointment_date).toLocaleDateString('ro-RO');
    const time = appointment.appointment_time;

    const emailSubject = `Reamintire programare - OptoCRM`;
    const emailBody = `
      <h2>Programare consultație optometrică</h2>
      <p>Stimate/ă ${patient.first_name} ${patient.last_name},</p>
      <p>Aveți o programare la clinica <strong>${clinicName}</strong>:</p>
      <ul>
        <li><strong>Data:</strong> ${date}</li>
        <li><strong>Ora:</strong> ${time}</li>
      </ul>
      <p>Vă rugăm să confirmați prezența sau să sunați pentru reprogramare.</p>
      <p>Cu stimă,<br>${clinicName}</p>
    `;

    const smsMessage = `OptoCRM: Reamintire programare la ${clinicName} pe ${date} ora ${time}. Vă așteptăm!`;

    let results = { email: null, sms: null };

    // Trimite email dacă există adresa
    if (patient.email) {
      results.email = await this.sendEmail(patient.email, emailSubject, emailBody);
    }

    // Trimite SMS dacă există numărul de telefon
    if (patient.phone) {
      results.sms = await this.sendSMS(patient.phone, smsMessage);
    }

    return results;
  }

  async sendSixMonthReminder(patient, lastConsultationDate, clinicName) {
    const lastDate = new Date(lastConsultationDate).toLocaleDateString('ro-RO');
    
    const emailSubject = `Este timpul pentru un control periodic - ${clinicName}`;
    const emailBody = `
      <h2>Control periodic recomandat</h2>
      <p>Stimate/ă ${patient.first_name} ${patient.last_name},</p>
      <p>Au trecut 6 luni de la ultima consultație (${lastDate}) la clinica <strong>${clinicName}</strong>.</p>
      <p>Este recomandat să efectuați un control periodic pentru a verifica vederea și sănătatea ochilor.</p>
      <p>Sunați-ne pentru a programa o nouă consultație.</p>
      <p>Cu stimă,<br>${clinicName}</p>
    `;

    const smsMessage = `OptoCRM: Au trecut 6 luni de la ultimul control. Programați o nouă consultație la ${clinicName}.`;

    let results = { email: null, sms: null };

    if (patient.email) {
      results.email = await this.sendEmail(patient.email, emailSubject, emailBody);
    }

    if (patient.phone) {
      results.sms = await this.sendSMS(patient.phone, smsMessage);
    }

    return results;
  }
}

module.exports = new NotificationService();
