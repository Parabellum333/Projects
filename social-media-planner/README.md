# Social Media Planner - Micro-SaaS

O aplicație web completă pentru planificarea și gestionarea conținutului de social media.

## 🚀 Funcționalități

- **Generare AI de Conținut**: Creează postări optimizate folosind OpenAI GPT-4
- **Planificare Multi-Platform**: Instagram, Facebook, LinkedIn, TikTok
- **Calendar Vizual Interactiv**: FullCalendar pentru o vizualizare clară a postărilor
- **Integrare Google Calendar**: Sincronizează postările cu calendarul tău
- **Integrare Notion**: Salvează postările în baze de date Notion
- **Sistem de Autentificare**: Login și înregistrare securizate
- **Dashboard Intuitiv**: Statistici și postări recente
- **Abonament Simplu**: $15/lună pentru acces complet

## 📁 Structura Proiectului

```
social-media-planner/
├── app.js                 # Punctul principal de intrare
├── package.json           # Dependințe și configurație
├── .env.example          # Variabile de mediu exemplu
├── config/
│   └── database.js       # Configurare SQLite
├── routes/
│   ├── auth.js           # Rute autentificare
│   ├── dashboard.js      # Rute dashboard și postări
│   └── integrations.js   # Rute integrări
├── services/
│   ├── openaiService.js  # Serviciu OpenAI
│   ├── googleCalendarService.js  # Serviciu Google Calendar
│   └── notionService.js  # Serviciu Notion
├── views/
│   ├── index.ejs         # Homepage
│   ├── login.ejs         # Login
│   ├── register.ejs      # Înregistrare
│   ├── dashboard.ejs     # Dashboard principal
│   ├── calendar.ejs      # Calendar vizual
│   ├── post-form.ejs     # Formular postare
│   ├── integrations.ejs  # Pagina integrări
│   └── notion-setup.ejs  # Configurare Notion
└── public/
    └── css/
        └── style.css     # Stiluri CSS
```

## 🛠️ Tehnologii Utilizate

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS + FullCalendar.js
- **Baza de Date**: SQLite (better-sqlite3)
- **AI**: OpenAI API (GPT-4)
- **Integrări**: Google Calendar API, Notion API

## 📦 Instalare

### 1. Clonează repository-ul

```bash
cd social-media-planner
```

### 2. Instalează dependințele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env` cu cheile tale API:

```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=your-super-secret-session-key

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key

# Google Calendar
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback

# Notion
NOTION_API_KEY=your-notion-api-key
NOTION_DATABASE_ID=your-notion-database-id
```

### 4. Pornește aplicația

```bash
# Development
npm run dev

# Production
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 🔑 Configurare Integrări

### Google Calendar

1. Accesează [Google Cloud Console](https://console.cloud.google.com/)
2. Creează un proiect nou
3. Activează Google Calendar API
4. Creează credentiale OAuth 2.0
5. Adaugă URI de redirect: `http://localhost:3000/auth/google/callback`
6. Copiază Client ID și Client Secret în `.env`

### Notion

1. Accesează [Notion Integrations](https://www.notion.so/my-integrations)
2. Click pe "+ New integration"
3. Dă un nume și selectează workspace-ul
4. Copiază "Internal Integration Token"
5. Deschide baza de date din Notion
6. Click "..." → "Connections" → Connect to your integration
7. Copiază Database ID din URL
8. Adaugă token-ul și database ID în `.env`

### OpenAI

1. Accesează [OpenAI Platform](https://platform.openai.com/)
2. Creează un cont și adaugă metoda de plată
3. Generează un API Key
4. Adaugă key-ul în `.env`

## 💰 Model de Prețuri

**Plan Professional - $15/lună**

Include:
- ✅ Postări nelimitate
- ✅ Generare AI cu GPT-4
- ✅ 4 Platforme sociale
- ✅ Calendar vizual interactiv
- ✅ Integrare Google Calendar
- ✅ Integrare Notion
- ✅ Suport prioritar

## 🎯 Utilizare

### Crearea unei Postări

1. Navighează la "Postare Nouă" din meniu
2. Completează conținutul sau folosește butonul "Generează cu AI"
3. Selectează platformele țintă
4. Setează data și ora programării
5. Alege statusul (Draft/Programat/Publicat)
6. Bifează opțiunile de sincronizare (Google Calendar, Notion)
7. Click pe "Creează Postarea"

### Generare AI

1. Click pe butonul "🤖 Generează cu AI"
2. Introdu subiectul postării
3. Selectează platforma și tonul dorit
4. Click "Generează"
5. Conținutul generat va fi inserat automat

### Vizualizare Calendar

1. Accesează pagina "Calendar"
2. Vezi toate postările programate într-o vedere lunară/săptămânală
3. Click pe o postare pentru a o edita
4. Filtrează după status sau platformă

## 🔒 Securitate

- Parole hash-uite cu bcrypt
- Session management securizat
- CSRF protection
- Input validation
- SQL injection prevention (prepared statements)

## 📝 License

MIT License

## 👨‍💻 Dezvoltare

### Adăugare Funcționalități Noi

1. Creează o nouă rută în `routes/`
2. Adaugă serviciile necesare în `services/`
3. Creează view-urile în `views/`
4. Actualizează stilurile în `public/css/`

### Testare

```bash
# Rulează în mod development
npm run dev

# Accesează http://localhost:3000
```

## 🤝 Contribuție

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/nume-funcționalitate`)
3. Commit schimbările (`git commit -am 'Adaugă funcționalitate X'`)
4. Push pe branch (`git push origin feature/nume-funcționalitate`)
5. Deschide un Pull Request

## 📞 Suport

Pentru întrebări sau probleme, te rugăm să deschizi un issue pe GitHub.

---

**Social Media Planner** © 2024 - Toate drepturile rezervate.
