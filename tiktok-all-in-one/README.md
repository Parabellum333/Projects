# 🎵 TikTok All-in-One Platform

O platformă completă care integrează 10 funcționalități TikTok într-un singur proiect.

## 🚀 Funcționalități

### 1. TikTok Shop Product Research
- Produse trending cu GMV și rate de conversie
- Filtrare după categorie, preț, performanță
- Calcul automat al trend score

### 2. Auto Like & Comment Bot
- Automatizare like-uri și comentarii
- Campaign-based cu targetare pe hashtag-uri
- Rate limiting pentru siguranță

### 3. Content Repurposer
- Transformă video lung în clipuri scurte
- Subtitrări automate
- Procesare cu FFmpeg

### 4. TikTok Live Interactive
- Overlay cu jocuri și sondaje
- Tracking donații în timp real
- Polls interactive

### 5. Ad Spy
- Colectare reclame TikTok
- Chrome extension integration
- Analytics engagement

### 6. Scheduler & Analytics
- Programare postări
- Rapoarte KPI detaliate
- Tracking metrici

### 7. Comment-to-DM Automation
- Trigger pe cuvinte cheie
- Răspunsuri automate
- Logging conversații

### 8. Affiliate Video Generator
- Generare scripturi AI
- Video pentru TikTok Shop
- Integrare produse

### 9. Trend Alerts
- Monitorizare sunete virale
- Tracking hashtag-uri
- Detecție efecte noi

### 10. Follower Analytics
- Demografie followers
- Growth tracking
- Top content analysis

## 📁 Structura Proiectului

```
tiktok-all-in-one/
├── backend/
│   ├── config/          # Configurații
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── middleware/      # Express middleware
│   ├── uploads/         # Fișiere uploadate
│   ├── app.js           # Express app
│   └── server.js        # Entry point
├── frontend/
│   ├── views/           # EJS templates
│   │   └── dashboard/   # Dashboard pages
│   └── public/          # Static files
│       ├── css/         # Stylesheets
│       └── js/          # Client scripts
├── chrome-extension/    # Extensie Chrome
│   ├── src/
│   │   ├── background/  # Service worker
│   │   ├── content/     # Content scripts
│   │   └── popup/       # Popup UI
│   └── manifest.json
├── scripts/             # Scripturi utilitare
├── .env.example         # Environment template
├── package.json
└── README.md
```

## 🔧 Instalare

### 1. Clone și instalare dependențe

```bash
cd tiktok-all-in-one
npm install
```

### 2. Configurare environment

```bash
cp .env.example .env
# Editează .env cu credențialele tale
```

### 3. Inițializare database

```bash
npm run init-db
```

### 4. Pornire server

```bash
# Development
npm run dev

# Production
npm start
```

Serverul va rula pe `http://localhost:3000`

## 🔌 Chrome Extension

### Instalare extensie:

1. Deschide Chrome și mergi la `chrome://extensions/`
2. Activează "Developer mode"
3. Click "Load unpacked"
4. Selectează folderul `chrome-extension/`

### Utilizare extensie:

- Navighează pe TikTok.com
- Extensia va detecta automat reclamele
- Trend-urile sunt monitorizate continuu
- Click pe icon pentru statistici

## 🔑 Configurare TikTok API

1. Mergi la [TikTok for Developers](https://developers.tiktok.com/)
2. Creează o aplicație nouă
3. Obține Client Key și Client Secret
4. Setează Redirect URI: `http://localhost:3000/auth/tiktok/callback`
5. Adaugă credențialele în `.env`

## 🛠️ Tehnologii Utilizate

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Database**: SQLite (better-sqlite3)
- **Chrome Extension**: Manifest V3
- **Video Processing**: FFmpeg
- **Browser Automation**: Puppeteer
- **AI Integration**: OpenAI API
- **Auth**: Passport.js (OAuth 2.0)

## 📝 Variabile Environment

```env
# TikTok API
TIKTOK_CLIENT_KEY=your_key
TIKTOK_CLIENT_SECRET=your_secret
TIKTOK_REDIRECT_URI=http://localhost:3000/auth/tiktok/callback

# OpenAI
OPENAI_API_KEY=your_openai_key

# Database
DATABASE_PATH=./backend/data/tiktok.db

# Session
SESSION_SECRET=change_this_secret

# Server
PORT=3000
NODE_ENV=development

# FFmpeg
FFMPEG_PATH=/usr/bin/ffmpeg

# Puppeteer
PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable
```

## 🚀 Comenzi Disponibile

```bash
npm start              # Start server production
npm run dev            # Start server development
npm run init-db        # Initialize database
npm run seed           # Seed sample data
npm run bot:like-comment  # Start bot campaign
npm run video:process     # Process video
npm run trend-monitor     # Monitor trends
```

## ⚠️ Avertismente Importante

1. **Folosește responsabil** - Automations pot încălca ToS TikTok
2. **Rate limiting** - Respectă limitele API
3. **Date personale** - Nu stoca informații sensibile
4. **Testare locală** - Testează înainte de production

## 📄 License

MIT License - vezi LICENSE file

## 👨‍💻 Contributing

1. Fork projectul
2. Creează branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push (`git push origin feature/AmazingFeature`)
5. Deschide Pull Request

## 🆘 Support

Pentru issues și întrebări, deschide un issue pe GitHub.

---

**Notă**: Acest proiect este pentru scopuri educaționale. Folosește-l responsabil și respectă Termenii și Condițiile TikTok.
