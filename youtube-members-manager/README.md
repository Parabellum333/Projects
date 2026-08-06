# YouTube Members Manager

Aplicație web pentru gestionarea membrilor de canal YouTube cu funcționalități complete de administrare, comunicare automată și rapoarte.

## Funcționalități

- **Conectare OAuth 2.0** - Autentificare securizată prin Google/YouTube
- **Dashboard Interactiv** - Statistici în timp real despre membri
  - Număr total de membri
  - Creștere săptămânală și lunară
  - Top membri după durată
- **Gestionare Membri** - Adăugare, editare, ștergere membri
- **Mesaje Automate** 
  - Mesaje de bun venit pentru noi membri
  - Programare mesaje personalizate
  - Felicitări automate de aniversare
- **Export CSV** - Descarcă lista completă de membri
- **Rapoarte PDF** - Generează rapoarte lunare automate
- **Cron Jobs** - Automatizări pentru mesaje și rapoarte

## Structura Proiectului

```
youtube-members-manager/
├── app.js                 # Fișier principal aplicație
├── package.json           # Dependințe Node.js
├── .env.example          # Exemplu variabile de mediu
├── config/
│   ├── database.js       # Configurare SQLite
│   └── passport.js       # Configurare OAuth 2.0
├── models/               # Modele date (opțional)
├── routes/
│   ├── auth.js           # Rute autentificare
│   ├── dashboard.js      # Rute dashboard
│   ├── members.js        # Rute gestionare membri
│   ├── messages.js       # Rute mesaje programate
│   └── reports.js        # Rute rapoarte
├── services/
│   ├── youtubeService.js # Integrare YouTube API
│   ├── emailService.js   # Serviciu email (nodemailer)
│   ├── memberService.js  # Logică business membri
│   ├── reportService.js  # Generare rapoarte PDF
│   ├── scheduledMessageService.js # Mesaje programate
│   └── cronJobs.js       # Job-uri automate
├── views/
│   ├── index.ejs         # Pagină principală
│   ├── login.ejs         # Login
│   ├── dashboard.ejs     # Dashboard
│   ├── 404.ejs           # Eroare 404
│   ├── error.ejs         # Eroare server
│   ├── partials/
│   │   └── header.ejs    # Header comun
│   ├── members/
│   │   └── index.ejs     # Lista membri
│   ├── messages/
│   │   ├── scheduled.ejs # Mesaje programate
│   │   └── logs.ejs      # Istoric mesaje
│   └── reports/
│       └── index.ejs     # Rapoarte
├── public/
│   └── css/
│       └── style.css     # Stiluri CSS
├── data/                 # Baza de date SQLite (auto-generat)
├── exports/              # Exporturi CSV (auto-generat)
└── reports/              # Rapoarte PDF (auto-generat)
```

## Instalare

### 1. Clone și instalare dependințe

```bash
cd youtube-members-manager
npm install
```

### 2. Configurare variabile de mediu

Copiați `.env.example` în `.env` și completați valorile:

```bash
cp .env.example .env
```

Editați `.env` cu credențialele dvs.:

```env
# YouTube OAuth 2.0 Credentials
YOUTUBE_CLIENT_ID=your_client_id
YOUTUBE_CLIENT_SECRET=your_client_secret
YOUTUBE_REDIRECT_URI=http://localhost:3000/auth/google/callback

# Session Secret
SESSION_SECRET=your_random_secret_here

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=your_email@gmail.com

# Application Settings
PORT=3000
BASE_URL=http://localhost:3000
DATABASE_PATH=./data/members.db
```

### 3. Obținere credențiale YouTube API

1. Accesați [Google Cloud Console](https://console.cloud.google.com/)
2. Creați un proiect nou
3. Activați YouTube Data API v3
4. Configurați ecranul de consent OAuth
5. Creați credențiale OAuth 2.0
6. Adăugați URI-ul de redirect: `http://localhost:3000/auth/google/callback`
7. Copiați Client ID și Client Secret în `.env`

### 4. Configurare Email (Gmail)

Pentru Gmail:
1. Activați autentificarea în 2 pași
2. Generați o parolă de aplicație [here](https://myaccount.google.com/apppasswords)
3. Folosiți parola generată în `.env`

## Utilizare

### Pornire aplicație

```bash
# Development
npm run dev

# Production
npm start
```

Accesați `http://localhost:3000`

### Flux de lucru recomandat

1. **Autentificare** - Conectați-vă cu contul Google asociat canalului YouTube
2. **Sincronizare membri** - Din dashboard, apăsați "Sincronizează Membri"
3. **Gestionare** - Adăugați manual membri sau gestionați-i pe cei existenți
4. **Comunicare** - Programați mesaje de bun venit sau personalizate
5. **Rapoarte** - Generați rapoarte lunare PDF
6. **Export** - Descărcați lista de membri în format CSV

## API YouTube

Aplicația folosește următoarele endpoint-uri YouTube:

- `channels.list` - Obținere informații canal
- `levelmemberships.list` - Listare membri canal (necesită aprobare specială)

**Notă:** API-ul YouTube Membership necesită aprobare suplimentară de la Google. Pentru testare, puteți adăuga membri manual.

## Tehnologii Utilizate

- **Backend:** Node.js + Express
- **Frontend:** EJS + CSS
- **Bază de date:** SQLite
- **Autentificare:** Passport.js (OAuth 2.0)
- **Email:** Nodemailer
- **PDF:** PDFKit
- **CSV:** csv-writer
- **Cron:** node-cron

## Securitate

- Parolele de aplicație nu sunt stocate în cod
- Session secret trebuie schimbat în producție
- HTTPS recomandat în producție
- Validare input pe toate formularele

## Limitări cunoscute

1. YouTube API pentru memberships necesită aprobare specială
2. Messaging direct prin YouTube nu este suportat de API
3. Email-urile sunt trimise prin SMTP extern

## Contribuție

1. Fork proiectul
2. Creează branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide Pull Request

## Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## Suport

Pentru probleme și întrebări, deschide un issue în repository.

---

**Dezvoltat cu ❤️ pentru creatorii de conținut YouTube**
