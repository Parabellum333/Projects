# 🎵 TikTok Trend Monitor

O aplicație web completă pentru monitorizarea trend-urilor TikTok în timp real.

## 🚀 Funcționalități

- **Dashboard în Timp Real**: Vizualizează cele mai populare sunete, hashtag-uri și efecte virale
- **Monitorizare Multiplă**: Urmărește trei tipuri de trend-uri: sunete, hashtag-uri și efecte
- **Alerte Personalizate**: Configurează notificări pe email când un trend depășește pragurile setate
- **Filtre Avansate**: Filtrează după categorie și țară
- **Istoric și Analiză**: Analizează evoluția trend-urilor în timp cu grafice interactive
- **Actualizare Automată**: Datele sunt sincronizate automat la fiecare oră
- **Integrare TikTok API**: Conectare la API-ul oficial TikTok (necesită aprobare)
- **Notificări Email**: Trimite alerte detaliate prin email folosind Nodemailer

## 📁 Structura Proiectului

```
tiktok-trend-monitor/
├── backend/
│   ├── config/
│   │   └── database.js          # Configurare SQLite
│   ├── routes/
│   │   ├── pages.js             # Rute pagini statice
│   │   ├── dashboard.js         # Rute dashboard și API trends
│   │   ├── alerts.js            # Rute gestionare alerte
│   │   └── history.js           # Rute istoric trend-uri
│   ├── services/
│   │   ├── tiktok-api-service.js # Serviciu TikTok API
│   │   ├── email-service.js      # Serviciu email (Nodemailer)
│   │   └── trend-service.js      # Logică business trend-uri
│   └── server.js                 # Server Express principal
├── frontend/
│   ├── views/
│   │   ├── index.ejs            # Pagina principală
│   │   ├── dashboard.ejs        # Dashboard trend-uri
│   │   ├── alerts.ejs           # Gestionare alerte
│   │   ├── history.ejs          # Istoric și analiză
│   │   ├── about.ejs            # Despre aplicație
│   │   └── error.ejs            # Pagină de eroare
│   └── public/
│       ├── css/
│       │   └── style.css        # Stiluri CSS
│       └── js/
│           ├── dashboard.js     # JavaScript dashboard
│           ├── alerts.js        # JavaScript alerte
│           └── history.js       # JavaScript grafice
├── database/                     # Baza de date SQLite
├── .env.example                  # Exemplu variabile de mediu
├── package.json                  # Dependențe Node.js
└── README.md                     # Documentație
```

## 🛠️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS + JavaScript
- **Baza de Date**: SQLite
- **API**: TikTok Research API (simulat în demo)
- **Email**: Nodemailer
- **Grafice**: Chart.js
- **Task-uri Programate**: Node-Cron

## 📦 Instalare

### 1. Clonează repository-ul

```bash
cd tiktok-trend-monitor
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env` cu configurațiile tale:

```env
# TikTok API Configuration
TIKTOK_CLIENT_KEY=your_client_key
TIKTOK_CLIENT_SECRET=your_client_secret
TIKTOK_REDIRECT_URI=http://localhost:3000/auth/tiktok/callback

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=TikTok Trend Monitor <noreply@tiktokmonitor.com>

# Application Settings
PORT=3000
SESSION_SECRET=your_secret_key
NODE_ENV=development
DATABASE_PATH=./database/trends.db

# Alert Thresholds
DEFAULT_VIEW_THRESHOLD=100000
DEFAULT_LIKE_THRESHOLD=10000
```

### 4. Pornește aplicația

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Aplicația va fi disponibilă la: `http://localhost:3000`

## 📊 Utilizare

### Dashboard

Accesează `/dashboard` pentru a vedea:
- Statistici generale despre trend-uri
- Top trend-uri virale
- Lista completă a trend-urilor cu filtre
- Buton de sincronizare manuală

### Creare Alertă

1. Accesează `/alerts`
2. Completează formularul cu:
   - Email-ul tău
   - Tipul de trend (opțional)
   - Categoria (opțional)
   - Țara (opțional)
   - Praguri pentru vizualizări și like-uri
3. Salvează alerta

Vei primi email când un trend corespunde criteriilor tale.

### Istoric și Analiză

1. Accesează `/history`
2. Selectează un trend din listă
3. Alege perioada de timp (7-90 zile)
4. Vizualizează graficul de evoluție și tabelul cu date

## 🔌 TikTok API Integration

Pentru a utiliza date reale de la TikTok:

1. Creează cont pe [TikTok Developer Portal](https://developers.tiktok.com/)
2. Solicită acces la Research API
3. Obține credentials (client key și secret)
4. Configurează în `.env`

**Notă**: În versiunea curentă, aplicația folosește date simulate pentru demonstrație.

## 📧 Configurare Email

Pentru Gmail:
1. Activează 2FA în contul Google
2. Generează o "App Password" 
3. Folosește app password în `.env`

Alte provider-e email sunt suportate modificând `EMAIL_HOST` și `EMAIL_PORT`.

## 🗄️ Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

- `trends`: Trend-uri curente
- `trend_history`: Istoric evoluție trend-uri
- `user_alerts`: Alerte utilizatori
- `notifications`: Notificări trimise

Baza de date este creată automat la prima rulare.

## ⏰ Task-uri Automate

- **Sincronizare trend-uri**: La fiecare oră (`0 * * * *`)
- **Verificare alerte**: La fiecare 15 minute (`*/15 * * * *`)

## 🎨 Personalizare

Poți personaliza:
- Culorile în `frontend/public/css/style.css` (variabile CSS)
- Pragurile implicite în `.env`
- Categoriile și țările în codul sursă

## 📝 License

MIT License

## 👨‍💻 Contribuție

Contribuțiile sunt binevenite! Te rog să:
1. Fork the project
2. Creează un branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Support

Pentru întrebări sau probleme, creează un issue în repository.

---

**Creat cu ❤️ pentru creatorii de conținut TikTok**
