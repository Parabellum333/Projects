# SEO Evaluator Pro - Extensie Chrome pentru Evaluare SEO în Timp Real

O extensie Chrome puternică care oferă evaluare SEO în timp real pentru conținutul pe care îl scrii în WordPress, Shopify sau orice alt CMS.

## 🚀 Funcționalități Principale

### Pentru Utilizatori
- **📊 Analiză în Timp Real**: Monitorizează conținutul în timp ce scrii
- **🎯 Metrici SEO Complete**:
  - Lungime conținut (cuvinte, caractere)
  - Scor de readabilitate (Flesch-Kincaid)
  - Densitate cuvinte cheie
  - Structură paragrafe și propoziții
- **💡 Sugestii Inteligente**: Recomandări contextuale pentru îmbunătățire
- **🤖 Integrare OpenAI**: Analiză avansată cu AI (opțional)
- **📁 Istoric Evaluări**: Salvează și urmărește progresul
- **🎨 Sidebar Interactiv**: Interfață modernă și ușor de folosit

### Compatibilitate
- ✅ WordPress (Gutenberg, Classic Editor)
- ✅ Shopify
- ✅ Orice CMS cu editor text
- ✅ Google Docs
- ✅ Notion
- ✅ Alte platforme de blogging

## 📁 Structura Proiectului

```
seo-evaluator-extension/
├── extension/                    # Extensia Chrome
│   ├── manifest.json            # Configurație extensie (Manifest V3)
│   ├── popup.html               # Popup principal
│   ├── popup.js                 # Logică popup
│   ├── scripts/
│   │   ├── background.js        # Service worker backend
│   │   └── content.js           # Content script pentru pagini
│   ├── styles/
│   │   └── sidebar.css          # Stiluri sidebar
│   └── icons/                   # Iconițe extensie
│
└── backend/                      # Server Backend Node.js
    ├── server.js                # Server Express principal
    ├── package.json             # Dependințe Node.js
    ├── .env.example             # Variabile de mediu exemplu
    ├── db/
    │   └── init.js              # Inițializare bază de date SQLite
    ├── routes/
    │   ├── analysis.js          # Endpoint-uri analiză conținut
    │   └── evaluations.js       # Endpoint-uri gestionare evaluări
    └── services/
        └── openaiService.js     # Serviciu integrare OpenAI API
```

## 🔧 Instalare

### 1. Instalare Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează "Developer mode" (colțul dreapta-sus)
3. Click pe "Load unpacked"
4. Selectează folderul `extension/` din acest proiect
5. Extensia va apărea în lista de extensii active

### 2. Instalare Backend (Opțional - pentru funcționalități AI)

```bash
cd backend

# Instalează dependințele
npm install

# Copiază fișierul de environment
cp .env.example .env

# Editează .env și adaugă cheia OpenAI (opțional)
# OPENAI_API_KEY=sk-your-api-key-here

# Inițializează baza de date
npm run init-db

# Pornește serverul
npm start
# Sau pentru development cu auto-reload:
npm run dev
```

Serverul va rula pe `http://localhost:3001`

## 📖 Utilizare

### În Browser

1. Navighează la orice pagină cu un editor de text (WordPress, Shopify, etc.)
2. Vei vedea un buton verde "🔍 SEO" în colțul dreapta-sus
3. Click pe buton pentru a deschide sidebar-ul
4. Introdu cuvintele cheie țintă (separate prin virgulă)
5. Începe să scrii - analiza se face automat în timp real!

### Metrici Afișate

- **Cuvinte**: Număr total de cuvinte în conținut
- **Readability**: Scor de lizibilitate (0-100)
- **Propoziții**: Număr de propoziții
- **Paragrafe**: Număr de paragrafe

### Sugestii

Extensia oferă sugestii în trei categorii:
- 🟢 **Success**: Ce faci bine
- 🔵 **Info**: Îmbunătățiri minore
- 🟡 **Warning**: Probleme care necesită atenție

## 🔌 API Backend

### Endpoint-uri Disponibile

#### Analiză Conținut
```bash
POST http://localhost:3001/api/analyze
Content-Type: application/json

{
  "text": "Conținutul tău...",
  "keywords": "seo, marketing, content",
  "title": "Titlu articol"
}
```

#### Salvare Evaluare
```bash
POST http://localhost:3001/api/evaluations
Content-Type: application/json

{
  "url": "https://site.ro/articol",
  "title": "Titlu",
  "keywords": "seo, marketing",
  "metrics": { ... },
  "suggestions": [ ... ]
}
```

#### Istoric Evaluări
```bash
GET http://localhost:3001/api/evaluations
GET http://localhost:3001/api/evaluations/stats
```

#### Îmbunătățire Conținut cu AI
```bash
POST http://localhost:3001/api/improve
Content-Type: application/json

{
  "text": "Conținutul tău...",
  "keywords": "seo, marketing"
}
```

#### Generare Meta Tag-uri cu AI
```bash
POST http://localhost:3001/api/meta-tags
Content-Type: application/json

{
  "text": "Conținutul tău...",
  "keywords": "seo, marketing",
  "title": "Titlu"
}
```

## ⚙️ Configurare

### Variabile de Mediu (.env)

```env
# Port server
PORT=3001

# Cheie API OpenAI (opțional)
OPENAI_API_KEY=sk-your-api-key-here

# Path bază de date
DATABASE_PATH=./db/seo_evaluator.db

# CORS (opțional)
ALLOWED_ORIGINS=*
```

## 🛠️ Dezvoltare

### Extensie Chrome

Pentru a reîncărca extensia în timpul dezvoltării:
1. Mergi la `chrome://extensions/`
2. Click pe iconița de refresh lângă extensie

### Backend

```bash
# Development mode cu auto-reload
npm run dev

# Production mode
npm start
```

## 📝 Tehnologii Folosite

### Extensie
- **Manifest V3** - Standardul latest Chrome Extensions
- **Vanilla JavaScript** - Fără framework-uri greoaie
- **CSS3** - Animații și gradient-uri moderne

### Backend
- **Node.js** - Runtime JavaScript
- **Express** - Framework web
- **SQLite** - Bază de date lightweight
- **OpenAI API** - Analiză AI avansată

## 🔒 Confidențialitate

- Extensia rulează local în browser
- Datele sunt procesate local (fallback când backend-ul nu e disponibil)
- Backend-ul opțional poate fi rulat local
- Nu colectăm date personale fără consimțământ

## 🐛 Depanare

### Extensia nu apare
- Verifică că ai activat "Developer mode" în chrome://extensions/
- Reîncarcă extensia cu butonul de refresh

### Backend-ul nu pornește
- Verifică dacă portul 3001 este liber
- Asigură-te că ai instalat toate dependințele: `npm install`
- Verifică fișierul .env

### OpenAI nu funcționează
- Verifică că ai o cheie API validă în .env
- Asigură-te că ai credit în contul OpenAI
- Extensia funcționează și fără OpenAI (mod local)

## 📄 Licență

Acest proiect este open-source și disponibil sub licență MIT.

## 🤝 Contribuție

Contribuțiile sunt bine venite! Te rugăm să:
1. Fork the project
2. Creează un branch pentru feature-ul tău
3. Commit modificările
4. Push către branch
5. Deschide un Pull Request

## 📞 Suport

Pentru întrebări sau probleme, te rugăm să deschizi un issue în repository.

---

**SEO Evaluator Pro** - Optimizarea conținutului tău, simplificată! 🚀
