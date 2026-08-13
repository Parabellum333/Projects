# OptoCRM - Micro-SaaS CRM pentru Optometriști

![OptoCRM](https://img.shields.io/badge/OptoCRM-v1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

Un sistem CRM specializat pentru optometriști independenți, care oferă gestionarea completă a pacienților, programărilor, consultațiilor și rețetelor oculare.

## 🌟 Funcționalități

### Gestionare Pacienți
- Adăugare, editare, ștergere pacienți
- Căutare după nume, telefon sau email
- Istoric complet al consultațiilor
- Date de contact și note personalizate

### Programări
- Calendar integrat pentru programări
- Statusuri: programat, completat, anulat
- Reminder-e automate SMS/Email
- Vizualizare pe zile

### Consultații & Rețete
- Formular complet de consultație optometrică
- Câmpuri pentru: acuitate vizuală, sferă, cilindru, ax, distanță pupilară
- Diagnostic și recomandări
- Imprimare rețete în format profesional

### Reminder-e Automate
- **Reminder programări**: Trimis automat cu 24h înainte
- **Reminder 6 luni**: Contactare pacienți pentru control periodic
- Integrare cu **Nodemailer** (email) și **Twilio** (SMS)

### Dashboard
- Statistici în timp real
- Număr total pacienți
- Programări lunare
- Lista pacienților pentru reminder 6 luni
- Acțiuni rapide

### Sistem de Abonament
- Preț: **$29/lună**
- Acces la toate funcționalitățile
- Protecție rute prin verificare abonament activ

## 🛠️ Tehnologii Utilizate

| Componentă | Tehnologie |
|------------|-----------|
| Backend | Node.js + Express |
| Frontend | EJS + CSS |
| Bază de Date | SQLite (better-sqlite3) |
| Email | Nodemailer |
| SMS | Twilio |
| Job-uri Cron | node-cron |
| Autentificare | bcryptjs + express-session |

## 📁 Structura Proiectului

```
opto-crm/
├── app.js                 # Fișier principal aplicație
├── package.json           # Dependințe
├── .env.example           # Variabile de mediu
├── config/
│   └── database.js        # Configurare SQLite
├── models/
│   ├── User.js            # Model utilizator
│   ├── Patient.js         # Model pacient
│   ├── Consultation.js    # Model consultație
│   └── Appointment.js     # Model programare
├── routes/
│   ├── auth.js            # Rute autentificare
│   ├── patients.js        # Rute pacienți
│   ├── consultations.js   # Rute consultații
│   ├── appointments.js    # Rute programări
│   ├── dashboard.js       # Rute dashboard
│   ├── subscription.js    # Rute abonament
│   └── reminders.js       # Job-uri cron reminder-e
├── services/
│   └── NotificationService.js  # Serviciu email/SMS
├── views/
│   ├── layout.ejs         # Layout principal
│   ├── login.ejs          # Pagina login
│   ├── register.ejs       # Pagina înregistrare
│   ├── dashboard.ejs      # Dashboard
│   ├── subscription.ejs   # Pagina abonament
│   ├── patients/          # View-uri pacienți
│   ├── consultations/     # View-uri consultații
│   └── appointments/      # View-uri programări
└── public/
    └── css/
        └── style.css      # Stiluri CSS
```

## 🚀 Instalare și Pornire

### 1. Clonare și instalare dependințe

```bash
cd opto-crm
npm install
```

### 2. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env` și completați valorile:

```bash
cp .env.example .env
```

Editați `.env` cu configurațiile dumneavoastră:

```env
PORT=3000
NODE_ENV=development
DATABASE_PATH=./data/optocrm.db
SESSION_SECRET=your-secret-key-change-in-production

# Email (Gmail exemplu)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Twilio (opțional pentru SMS)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890

SUBSCRIPTION_PRICE=29
```

### 3. Pornire aplicație

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Aplicația va fi disponibilă la: **http://localhost:3000**

## 📋 Utilizare

### Primul Pas
1. Accesați http://localhost:3000
2. Înregistrați un cont nou cu datele clinicii
3. Activați abonamentul (simulat în versiunea demo)
4. Începeți să adăugați pacienți!

### Flux Tipic de Lucru

1. **Adăugare Pacient Nou**
   - Meniu → Pacienți → Pacient Nou
   - Completați datele de contact

2. **Programare Consultație**
   - Meniu → Programări → Programare Nouă
   - Selectați pacientul și data/ora

3. **Consultație Optometrică**
   - Din pagina pacientului → Consultație Nouă
   - Completați toți parametrii optometrici
   - Salvați și imprimați rețeta

4. **Reminder-e Automate**
   - Rulează zilnic la ora 9:00 AM
   - Verifică programările din următoarele 24h
   - Identifică pacienții la 6 luni de la ultima consultație

## 🔒 Securitate

- Parole hash-uite cu bcryptjs
- Sesiuni securizate
- Protecție CSRF (de implementat în production)
- Validare input-uri
- Izolare date per utilizator (fiecare clinică vede doar pacienții proprii)

## 📧 Configurare Email (Gmail)

Pentru a folosi Gmail ca server SMTP:

1. Activați "2-Step Verification" în contul Google
2. Generați un "App Password" din setările de securitate
3. Folosiți App Password în `.env` la `EMAIL_PASS`

## 📱 Configurare Twilio SMS

1. Creați cont pe [Twilio](https://www.twilio.com/)
2. Obțineți Account SID și Auth Token din dashboard
3. Cumpărați un număr de telefon Twilio
4. Completați valorile în `.env`

În development, SMS-urile sunt simulate în consolă.

## 💳 Integrare Plăți (Production)

În versiunea curentă, activarea abonamentului este simulată. Pentru production:

- Integrați **Stripe** sau **PayPal**
- Modificați ruta `/subscription/activate`
- Adăugați webhook pentru confirmare plăți

## 🤝 Contribuire

Contribuțiile sunt binevenite! Vă rugăm să:

1. Faceți fork la proiect
2. Creați un branch pentru feature (`git checkout -b feature/NewFeature`)
3. Commit changes (`git commit -m 'Add NewFeature'`)
4. Push (`git push origin feature/NewFeature`)
5. Deschideți un Pull Request

## 📄 Licență

Acest proiect este licențiat sub MIT License.

## 👨‍💻 Suport

Pentru întrebări sau suport tehnic:
- Email: support@optocrm.com
- Documentație: /docs

---

**OptoCRM** - Soluția completă pentru gestionarea clinicii tale optometrice! 👁️✨
