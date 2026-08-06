# YouTube AI Summarizer - Rezumat AI al Videoclipurilor YouTube

O aplicație web completă și extensie Chrome pentru generarea de rezumate AI ale videoclipurilor YouTube.

## Funcționalități

### Extensie Chrome
- **Preia URL-ul videoclipului curent** automat din pagina YouTube
- **Sidebar personalizat** care afișează rezumatul direct pe pagina YouTube
- **Popup cu controale** pentru activarea/dezactivarea funcțiilor
- **Salvare în istoric** a rezumatelor generate (maxim 50 de intrări)
- **Curățare automată** a istoricului vechi de peste 30 de zile

### Backend (Node.js + Express)
- **Extrage subtitrările** prin YouTube Data API
- **Trimite subtitrările la OpenAI API** pentru procesare
- **Generează rezumat în 5-7 puncte cheie**
- **Dashboard admin** cu toate rezumatele generate
- **Baza de date SQLite** pentru stocarea rezumatelor
- **Cache inteligent** - nu regenera rezumate pentru același video

### Dashboard Web
- Vizualizare toate rezumatele generate
- Generare rezumat pentru orice video ID
- Istoric complet cu căutare și filtrare
- Statistici și analytics

## Structura Proiectului

```
youtube-integrator/
├── backend/
│   ├── models/
│   │   ├── database.js          # Configurare SQLite
│   │   ├── Summary.js           # Model pentru rezumate
│   │   ├── Video.js             # Model pentru videouri
│   │   └── User.js              # Model pentru utilizatori
│   ├── routes/
│   │   ├── summary.js           # Endpoint-uri pentru rezumate
│   │   ├── seo.js               # Endpoint-uri SEO
│   │   ├── auth.js              # Autentificare
│   │   └── pages.js             # Route pentru pagini
│   ├── services/
│   │   ├── AIService.js         # Integrare OpenAI
│   │   ├── YouTubeService.js    # Integrare YouTube API
│   │   └── SponsorBlockService.js
│   ├── views/
│   │   └── dashboard/
│   │       ├── index.ejs        # Dashboard principal
│   │       └── summary.ejs      # Pagină rezumate
│   ├── data/
│   │   └── database.sqlite      # Baza de date
│   └── server.js                # Server Express
├── extension/
│   ├── scripts/
│   │   ├── background.js        # Service worker
│   │   ├── content.js           # Content script
│   │   └── sidebar.js           # Sidebar pentru rezumate
│   ├── popup/
│   │   ├── popup.html           # Interfață popup
│   │   └── popup.js             # Logică popup
│   ├── icons/                   # Iconițe extensie (SVG)
│   │   ├── icon16.svg
│   │   ├── icon48.svg
│   │   └── icon128.svg
│   └── manifest.json            # Manifest v3
├── .env.example
├── package.json
└── README.md
```

## Instalare

### 1. Clone și instalare dependențe

```bash
cd youtube-integrator
npm install
```

### 2. Configurare variabile de mediu

Copiați `.env.example` în `.env` și completați valorile:

```bash
cp .env.example .env
```

Editați `.env` cu cheile dvs.:

```env
# Server
PORT=3000
NODE_ENV=development
SESSION_SECRET=your-secret-key-change-in-production-min-32-chars

# Database
DATABASE_PATH=./backend/data/database.sqlite

# YouTube Data API
YOUTUBE_API_KEY=your_youtube_api_key_here
YOUTUBE_CLIENT_ID=your_google_oauth_client_id
YOUTUBE_CLIENT_SECRET=your_google_oauth_client_secret
YOUTUBE_REDIRECT_URI=http://localhost:3000/auth/google/callback

# OpenAI API
OPENAI_API_KEY=your_openai_api_key_here
```

### 3. Obținere chei API

#### YouTube Data API
1. Accesați [Google Cloud Console](https://console.cloud.google.com/)
2. Creați un proiect nou
3. Activați "YouTube Data API v3"
4. Creați credentials (API Key)
5. Pentru OAuth: configurați ecranul de consimțământ OAuth
6. Creați OAuth Client ID
7. Adăugați URI-ul de redirect: `http://localhost:3000/auth/google/callback`

#### OpenAI API
1. Accesați [OpenAI Platform](https://platform.openai.com/)
2. Navigați la API Keys
3. Creați o cheie API nouă
4. Copiați cheia în `.env`

### 4. Pornire server

```bash
npm start
```

Serverul va porni la `http://localhost:3000`

### 5. Instalare extensie Chrome

1. Deschideți Chrome și navigați la `chrome://extensions/`
2. Activați "Developer mode" (colțul dreapta-sus)
3. Click "Load unpacked"
4. Selectați folderul `youtube-integrator/extension`
5. Extensia apare în lista de extensii instalate

## Utilizare

### Din Dashboard Web

1. Accesați `http://localhost:3000`
2. Login cu Google (necesar pentru API YouTube)
3. Navigați la "AI Summaries" în dashboard
4. Introduceți Video ID-ul YouTube
5. Click "Generate Summary"

### Din Extensie Chrome

1. Deschideți un videoclip YouTube
2. Click pe iconița extensiei
3. Click "📝 Generate Video Summary"
4. Rezumatul apare în popup
5. **Sidebar-ul se deschide automat** pe pagina YouTube
6. Click "💾 Save to History" pentru salvare

### Sidebar Personalizat

- Afișează rezumatul direct pe pagina YouTube
- Buton de refresh pentru regenerare
- Buton de salvare în istoric
- Minimizabil pentru a nu încurca vizionarea
- Design responsive cu scroll automat

## API Endpoints

### Summaries

```
POST /api/summary/summarize
Body: { "videoId": "dQw4w9WgXcQ" }
Response: {
  "videoId": "dQw4w9WgXcQ",
  "title": "Video Title",
  "summary": "Brief summary text...",
  "keyPoints": ["Point 1", "Point 2", ...],
  "cached": false
}

GET /api/summary/:videoId
Response: {
  "videoId": "dQw4w9WgXcQ",
  "summary": "...",
  "keyPoints": [...],
  "generatedAt": "2024-01-01T00:00:00Z"
}
```

### SEO Analysis

```
POST /api/seo/analyze
Body: { "videoId": "dQw4w9WgXcQ" }
Response: {
  "seoScore": 85,
  "optimizedTitle": "...",
  "suggestedTags": [...],
  "recommendations": [...]
}
```

## Tehnologii Folosite

- **Backend**: Node.js, Express.js
- **Bază de date**: SQLite (better-sqlite3)
- **AI**: OpenAI GPT-4
- **YouTube**: YouTube Data API v3
- **Frontend**: EJS templates
- **Extensie**: Chrome Extensions Manifest V3

## Securitate

- Autentificare prin Google OAuth 2.0
- Session-based authentication
- Helmet.js pentru security headers
- CORS configurat pentru localhost și extensie Chrome
- API keys protejate în variabile de mediu

## Dezvoltare

### Mod development

```bash
npm run dev
```

Acesta pornește serverul cu nodemon pentru reload automat.

### Debugging extensie

1. La `chrome://extensions/`, click "Inspect views" pe extensie
2. Se deschide DevTools pentru service worker
3. Pentru content script: DevTools normal pe pagina YouTube

## Troubleshooting

### Eroare: "No captions available"
- Videoclipul nu are subtitrări activate
- Încercați un alt videoclip cu CC activat

### Eroare: "API quota exceeded"
- Ați depășit limita gratuită YouTube API (10,000 units/zi)
- Așteptați resetarea zilnică sau solicitați quota suplimentară

### Extensia nu se încarcă
- Verificați dacă manifest.json este valid
- Asigurați-vă că toate fișierele sunt în folderul corect
- Reîncărcați extensia din chrome://extensions/

### Eroare de autentificare
- Verificați OAuth credentials în Google Cloud Console
- Asigurați-vă că redirect URI este corect
- Ștergeți cookie-urile și reîncercați login

## Contribuție

1. Fork repository
2. Creează branch (`git checkout -b feature/new-feature`)
3. Commit changes (`git commit -am 'Add new feature'`)
4. Push (`git push origin feature/new-feature`)
5. Deschide Pull Request

## License

MIT License - vezi fișierul LICENSE pentru detalii.

## Contact

Pentru întrebări sau suport, deschide un issue pe GitHub.
