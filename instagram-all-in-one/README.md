# Instagram All-in-One Automation Platform

O platformă completă de automatizare Instagram care integrează 10 funcționalități esențiale într-un singur proiect.

## 🚀 Funcționalități

### 1. **DM Automation Bot** 🤖
- Trimite DM-uri personalizate automat bazat pe trigger-e (cuvinte cheie, hashtag-uri, mențiuni)
- Configurare reguli de automatizare prin dashboard
- Logging complet al mesajelor trimise

### 2. **Story Auto-Reply** 💬
- Răspunde automat la mențiuni și răspunsuri din povești
- Integrare cu AI pentru răspunsuri contextuale

### 3. **Comment-to-DM Lead Capture** 📥
- Transformă comentariile în lead-uri calificate
- Conversie automată a utilizatorilor interesați

### 4. **Content Scheduler** 📅
- Programează postări și povești
- Previzualizare grid Instagram
- Publicare automată la orele programate

### 5. **Story Templates Generator** 🎨
- Generează template-uri AI pentru povești
- Personalizare culori brand, fonturi, elemente

### 6. **Analytics & Reporting** 📊
- Rapoarte automate PDF cu insight-uri
- Metrici detaliate: reach, engagement, impressions
- Grafice interactive cu Chart.js

### 7. **Hashtag Generator** #️⃣
- Generează hashtag-uri optimizate cu AI
- Grupuri de hashtag-uri salvabile
- Analiză performanță hashtag-uri

### 8. **Follower Growth Tracker** 📈
- Monitorizează creșterea și pierderea de followeri
- Snapshot-uri zilnice ale contului
- Detectare unfollowers

### 9. **Reels Editor AI** 🎬
- Taie videoclipuri cu FFmpeg
- Adaugă muzică, subtitrări, efecte
- Redimensionare automată pentru Reels (9:16)
- Compresie optimizată pentru Instagram

### 10. **Welcome DM Flow** 👋
- Trimite DM de bun venit noilor followeri
- Secvențe de mesaje programabile
- Delay configurabil între mesaje

## 🛠️ Tehnologii Utilizate

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS + Bootstrap 5
- **Bază de date**: SQLite (better-sqlite3)
- **Autentificare**: OAuth 2.0 Instagram Graph API
- **AI**: OpenAI GPT-4
- **Video Processing**: FFmpeg + fluent-ffmpeg
- **PDF Generation**: PDFKit
- **Charts**: Chart.js

## 📁 Structura Proiectului

```
instagram-all-in-one/
├── app.js                    # Entry point aplicație
├── package.json              # Dependențe npm
├── .env.example              # Variabile de mediu
├── config/
│   └── database.js           # Configurare SQLite
├── models/                   # Modele date (opțional)
├── routes/
│   ├── index.js              # Rute landing page
│   ├── auth.js               # Autentificare Instagram OAuth
│   ├── dashboard.js          # Dashboard principal
│   ├── posts.js              # Content scheduler
│   ├── leads.js              # Lead management
│   ├── analytics.js          # Analytics & rapoarte
│   ├── templates.js          # Story templates
│   ├── hashtags.js           # Hashtag generator
│   ├── reels.js              # Reels editor
│   └── settings.js           # Setări & automation rules
├── services/
│   ├── instagramService.js   # Instagram Graph API wrapper
│   ├── aiService.js          # OpenAI integration
│   └── reelsEditorService.js # FFmpeg video processing
├── bots/
│   ├── dm-automation-bot.js  # DM automation
│   └── welcome-flow-bot.js   # Welcome DM flow
├── middleware/               # Middleware custom
├── scripts/
│   └── init-database.js      # Inițializare DB
├── views/
│   ├── layouts/
│   │   └── main.ejs          # Layout principal
│   ├── pages/
│   │   ├── index.ejs         # Landing page
│   │   ├── dashboard.ejs     # Dashboard
│   │   └── ...               # Alte pagini
│   └── partials/
│       ├── header.ejs        # Header navigation
│       ├── sidebar.ejs       # Sidebar menu
│       └── scripts.ejs       # JavaScript comun
├── public/
│   ├── css/
│   │   └── style.css         # Stiluri custom
│   ├── js/
│   │   └── app.js            # JavaScript frontend
│   └── uploads/              # Fișiere încărcate
└── data/
    └── instagram.db          # Baza de date SQLite
```

## 🚀 Instalare

### 1. Clone & Install
```bash
cd instagram-all-in-one
npm install
```

### 2. Configurare Variabile de Mediu
```bash
cp .env.example .env
```

Editează `.env` cu valorile tale:

```env
# Instagram API
INSTAGRAM_APP_ID=tu_app_id
INSTAGRAM_APP_SECRET=tu_app_secret
INSTAGRAM_REDIRECT_URI=http://localhost:3000/auth/instagram/callback
INSTAGRAM_ACCESS_TOKEN=tu_access_token
INSTAGRAM_BUSINESS_ACCOUNT_ID=tu_account_id

# OpenAI
OPENAI_API_KEY=tu_openai_api_key

# Database
DATABASE_PATH=./data/instagram.db

# Session
SESSION_SECRET=schimbă_această_valoare_secretă

# Server
PORT=3000
NODE_ENV=development

# FFmpeg (pentru Reels Editor)
FFMPEG_PATH=/usr/bin/ffmpeg
FFPROBE_PATH=/usr/bin/ffprobe
```

### 3. Inițializare Bază de Date
```bash
npm run init-db
```

### 4. Instalare FFmpeg (pentru Reels Editor)

**Ubuntu/Debian:**
```bash
sudo apt update && sudo apt install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

**Windows:**
Descarcă de la [ffmpeg.org](https://ffmpeg.org/download.html)

### 5. Pornire Aplicație
```bash
# Development
npm run dev

# Production
npm start
```

Accesează `http://localhost:3000`

## 🔐 Configurare Instagram Developer

1. Accesează [Meta for Developers](https://developers.facebook.com/)
2. Creează o aplicație nouă de tip "Business"
3. Adaugă produsul "Instagram"
4. Configurează OAuth redirect URI: `http://localhost:3000/auth/instagram/callback`
5. Obține App ID și App Secret
6. Solicită permisiuni: `user_profile`, `user_media`, `instagram_basic`, `instagram_manage_insights`

## 🤖 Utilizare Bot-uri

### DM Automation Bot
Rulează automat la pornirea serverului. Poți configura reguli din `/settings/automation`.

### Welcome Flow Bot
Rulează automat la pornirea serverului. Configurează fluxuri din `/settings/welcome-flow`.

### Rulează Bot-uri Individual
```bash
# DM Automation
npm run bot:dm

# Story Reply
npm run bot:story

# Welcome Flow
npm run bot:welcome

# Comment to DM
npm run bot:comment
```

## 📱 API Endpoints

| Endpoint | Method | Descriere |
|----------|--------|-----------|
| `/auth/instagram` | GET | Autentificare OAuth |
| `/dashboard` | GET | Dashboard principal |
| `/posts` | GET/POST | Gestionare postări programate |
| `/leads` | GET/POST | Gestionare lead-uri |
| `/analytics` | GET | Analytics și rapoarte |
| `/analytics/report/generate` | POST | Generare raport PDF |
| `/templates` | GET/POST | Template-uri story |
| `/hashtags/generate` | POST | Generare hashtag-uri AI |
| `/reels` | GET/POST | Editor Reels |
| `/settings/automation` | GET/POST | Regulă automatizare DM |

## 🎯 Caracteristici Cheie

### Grid Preview
Previzualizare postări în layout-ul specific Instagram (3 coloane).

### AI Integration
- Generare caption-uri
- Optimizare hashtag-uri
- Răspunsuri automate la comentarii
- Insight-uri analytics

### Automation Rules
- Trigger: keyword, hashtag, mention, new_follower, story_reply
- Acțiuni: send_dm, add_lead, tag, ignore
- Priorități configurabile

## ⚠️ Limitări și Note

1. **Instagram API Limits**: Respectă rate limits-urile Instagram (200 requests/hour)
2. **DM Restrictions**: Instagram are limitări stricte pentru DM-uri automate
3. **Token Expiry**: Access token-urile expiră după 60 de zile - implementează refresh
4. **Business Account**: Majoritatea feature-urilor necesită Instagram Business Account

## 📄 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

1. Fork proiectul
2. Creează branch pentru feature (`git checkout -b feature/NewFeature`)
3. Commit schimbările (`git commit -am 'Add NewFeature'`)
4. Push (`git push origin feature/NewFeature`)
5. Creează Pull Request

## 📞 Support

Pentru probleme sau întrebări, deschide un issue pe GitHub.

---

**Dezvoltat cu ❤️ pentru Instagram Marketers și Content Creators**
