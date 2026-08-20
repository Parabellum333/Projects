# Email Inbox Manager

O aplicație web pentru gestionarea inteligentă a inbox-ului de email, folosind Gmail API și OpenAI pentru clasificare automată și generare de răspunsuri.

## Funcționalități

- **Conectare la Gmail API**: Autentificare OAuth 2.0 cu Google
- **Clasificare AI**: Email-urile sunt automat clasificate în categorii:
  - 🚨 Urgent - Email-uri importante și urgente
  - 👥 Social - Email-uri personale și social media
  - 🏷️ Promoții - Newslettere și oferte
  - 🗑️ Spam - Email-uri nedorite
- **Niveluri de Urgență**: High, Medium, Low bazat pe conținut
- **Răspunsuri Automate**: Generare răspunsuri profesionale pentru email-urile urgente folosind OpenAI
- **Prioritizare Inteligentă**: Scor de prioritate bazat pe urgență, categorie și vechime
- **Dashboard Statistici**: Grafice și insight-uri despre activitatea email

## Tehnologii

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS (responsive)
- **Baza de date**: SQLite
- **API-uri**: Gmail API, OpenAI API

## Structura Proiectului

```
email-inbox-manager/
├── app.js                 # Punctul de intrare al aplicației
├── config/
│   └── index.js          # Configurații aplicație
├── middleware/
│   └── auth.js           # Middleware autentificare
├── models/
│   ├── database.js       # Inițializare SQLite
│   ├── User.js           # Model User
│   └── Email.js          # Model Email
├── routes/
│   ├── auth.js           # Rute autentificare
│   ├── inbox.js          # Rute inbox
│   └── statistics.js     # Rute statistici
├── services/
│   ├── GmailService.js   # Serviciu Gmail API
│   └── OpenAIService.js  # Serviciu OpenAI
├── views/
│   ├── pages/            # Pagini EJS
│   │   ├── home.ejs
│   │   ├── dashboard.ejs
│   │   ├── inbox.ejs
│   │   ├── email-detail.ejs
│   │   ├── statistics.ejs
│   │   └── error.ejs
│   └── partials/         # Componente reutilizabile
│       ├── header.ejs
│       └── footer.ejs
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── main.js       # JavaScript frontend
├── .env.example          # Variabile de mediu exemplu
├── package.json
└── README.md
```

## Instalare

### 1. Clonare și instalare dependențe

```bash
cd email-inbox-manager
npm install
```

### 2. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env`:

```bash
cp .env.example .env
```

Editați `.env` cu credențialele voastre:

```env
# Gmail API Configuration
GMAIL_CLIENT_ID=your_gmail_client_id
GMAIL_CLIENT_SECRET=your_gmail_client_secret
GMAIL_REDIRECT_URI=http://localhost:3000/auth/google/callback

# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key

# Session Configuration
SESSION_SECRET=your_session_secret_random_string

# Application Configuration
PORT=3000
NODE_ENV=development
```

### 3. Configurare Gmail API

1. Accesați [Google Cloud Console](https://console.cloud.google.com/)
2. Creați un proiect nou
3. Activați Gmail API și Google OAuth2
4. Creați credentiale OAuth 2.0
5. Adăugați URI-ul de redirect: `http://localhost:3000/auth/google/callback`
6. Copiați Client ID și Client Secret în `.env`

### 4. Obținere cheie OpenAI

1. Accesați [OpenAI Platform](https://platform.openai.com/)
2. Creați un cont și generați o cheie API
3. Copiați cheia API în `.env`

### 5. Pornire aplicație

```bash
# Development
npm run dev

# Production
npm start
```

Accesați aplicația la: http://localhost:3000

## Utilizare

### Prima conectare

1. Faceți click pe "Connect Gmail"
2. Autorizați aplicația să acceseze contul Gmail
3. Veți fi redirecționat către dashboard

### Dashboard

- **Statistici overview**: Total email-uri, urgente, social, promoții, spam
- **Priority Inbox**: Primele 10 email-uri sortate după scorul de prioritate
- **Refresh**: Buton pentru a reîncărca email-urile din Gmail

### Navigare Inbox

- **All**: Toate email-urile
- **Urgent**: Doar email-urile urgente
- **Social**: Email-uri sociale
- **Promotions**: Promoții și newslettere
- **Spam**: Email-uri marcate ca spam

### Detaliu Email

Pentru fiecare email puteți vedea:
- Categoria și nivelul de urgență
- Scorul de prioritate
- Conținutul complet
- **Răspuns automat generat** (pentru email-urile urgente)
- Opțiunea de a edita și trimite răspunsul

### Statistici

Pagina de statistici include:
- Distribuția email-urilor pe categorii (grafic doughnut)
- Distribuția nivelurilor de urgență (grafic pie)
- Activitatea zilnică (grafic bar)
- Insight-uri automate

## Clasificare AI

Aplicația folosește OpenAI GPT-3.5 pentru:

1. **Clasificare email**: Analizează subiectul și conținutul pentru a determina categoria și urgența
2. **Generare răspunsuri**: Creează răspunsuri profesionale pentru email-urile urgente
3. **Prioritizare**: Calculează scorul de prioritate bazat pe multiple factori

## Scor de Prioritate

Algoritmul calculează scorul (0-100) bazat pe:
- Nivelul de urgență (+30 high, +20 medium, +10 low)
- Categoria (+40 urgent, +20 social, +10 promotions, -50 spam)
- Vechimea email-ului (+20 <2h, +15 <24h, +10 <72h)

## Baza de Date

SQLite stochează:
- **users**: Informații utilizatori și token-uri OAuth
- **emails**: Email-uri procesate cu clasificări
- **auto_responses**: Răspunsuri generate
- **statistics**: Statistici zilnice

## Securitate

- Token-uri OAuth stocate criptat
- Session-based authentication
- Validare input
- HTTPS recomandat în producție

## Limitări

- Rate limits Gmail API: 250 unități per user per second
- Rate limits OpenAI: Depinde de planul subscription
- SQLite nu este recomandat pentru trafic mare

## Dezvoltare Viitoare

- [ ] Suport pentru multiple conturi Gmail
- [ ] Reguli personalizate de clasificare
- [ ] Integrare cu alți provideri email
- [ ] Notificări push
- [ ] Etichete personalizate
- [ ] Export date
- [ ] API REST pentru integrări

## License

MIT

## Autor

Email Inbox Manager - Powered by Gmail API & OpenAI
