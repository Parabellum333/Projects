# AI Power Suite - Chrome Extension

O extensie Chrome all-in-one cu 10 funcționalități puternice integrate.

## Funcționalități

1. **AI Browser Companion** - Sidebar cu AI pentru rezumat pagină și chat
2. **Meeting Recorder & Summarizer** - Înregistrează întâlniri, transcrie și rezumă
3. **SEO Toolbar** - Metrici SEO (autoritate domeniu, backlink-uri, keyword-uri)
4. **AI Writing Assistant** - Reformulează, corectează și clarifică texte
5. **Price Tracker & Comparison** - Urmărește prețuri și alertează la scăderi
6. **Ad Blocker + Privacy Guard** - Blochează reclame și trackere
7. **Tab Manager & Session Saver** - Salvează și restaurează sesiuni de tab-uri
8. **PDF Chat & Editor** - Încarcă PDF, extrage text, chat cu AI
9. **Grammar & Spell Checker** - Corectează gramatica în orice câmp de text
10. **Dark Mode for All Sites** - Forțează modul întunecat

## Structura Proiectului

```
chrome-ai-extension/
├── backend/
│   ├── app.js                 # Server Express principal
│   ├── config/
│   │   ├── database.js        # Configurare SQLite
│   │   └── logger.js          # Configurare logging
│   ├── routes/
│   │   ├── ai-routes.js       # API AI (summarize, chat, rewrite)
│   │   ├── meeting-routes.js  # API întâlniri
│   │   ├── seo-routes.js      # API SEO metrics
│   │   ├── price-tracker-routes.js
│   │   ├── tab-manager-routes.js
│   │   ├── pdf-routes.js
│   │   └── user-routes.js
│   ├── services/
│   │   └── ai-service.js      # Serviciu OpenAI
│   └── middleware/
├── extension/
│   ├── manifest.json          # Manifest Chrome v3
│   ├── scripts/
│   │   ├── background/
│   │   │   ├── service-worker.js
│   │   │   ├── context-menu.js
│   │   │   ├── tab-manager.js
│   │   │   ├── price-tracker.js
│   │   │   └── meeting-recorder.js
│   │   └── content/
│   │       ├── ai-companion.js
│   │       ├── grammar-checker.js
│   │       ├── dark-mode.js
│   │       ├── writing-assistant.js
│   │       └── seo-toolbar.js
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.js
│   │   └── popup.css
│   ├── styles/
│   │   └── popup.css
│   ├── icons/
│   └── rules/
│       └── adblock-rules.json
├── .env.example
├── package.json
└── README.md
```

## Instalare

### 1. Backend Setup

```bash
cd chrome-ai-extension

# Instalează dependențele
npm install

# Copiază fișierul de environment
cp .env.example .env

# Editează .env și adaugă cheile API
# OPENAI_API_KEY=your_key_here

# Inițializează baza de date
npm run init-db

# Pornește serverul
npm start
# Sau pentru development:
npm run dev
```

Serverul va rula pe `http://localhost:3000`

### 2. Extensie Chrome Setup

1. Deschide Chrome și mergi la `chrome://extensions/`
2. Activează "Developer mode" (colțul din dreapta sus)
3. Click pe "Load unpacked"
4. Selectează folderul `extension/` din proiect
5. Extensia ar trebui să apară în lista ta

## Configurare API Keys

Editează fișierul `.env` cu cheile tale API:

```env
OPENAI_API_KEY=sk-your-openai-key
YOUTUBE_API_KEY=your-youtube-key
MOZ_API_ID=your-moz-id
MOZ_API_KEY=your-moz-key
JWT_SECRET=your-secret-key
```

## Utilizare

### AI Companion
- Click pe iconița extensiei în browser
- Deschide sidebar-ul apăsând butonul floating din colțul paginii
- Cere rezumatul paginii sau chattează cu AI

### Meeting Recorder
- Funcționează automat pe YouTube Meetings/Google Meet
- Înregistrarea se activează prin context menu

### SEO Toolbar
- Apare automat în colțul paginii
- Click pentru a vedea metricile SEO

### Dark Mode
- Toggle din popup-ul extensiei
- Se aplică pe toate site-urile

### Grammar Checker
- Verifică automat textul în câmpurile input
- Indicator vizual în colțul paginii

## Tehnologii Folosite

- **Backend**: Node.js, Express, SQLite (better-sqlite3)
- **Extensie**: Chrome Manifest V3, Service Workers
- **AI**: OpenAI GPT-4
- **Stocare**: chrome.storage.local, SQLite

## Permisiuni Extensie

- `activeTab` - Acces la tab-ul activ
- `tabs` - Management tab-uri
- `storage` - Stocare locală
- `scripting` - Injectare scripturi
- `contextMenus` - Meniu contextual
- `notifications` - Notificări
- `webRequest` - Interceptare request-uri (ad blocker)
- `declarativeNetRequest` - Blocare reclame

## License

MIT
