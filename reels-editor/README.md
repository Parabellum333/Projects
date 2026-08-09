# Reels Editor - Aplicație Web pentru Editare Automată Video

O aplicație web completă pentru editarea automată a videoclipurilor în format Reels/Shorts, cu funcționalități avansate de tăiere, adăugare muzică, subtitrări generate AI și filtre.

## 🎬 Funcționalități

- **Upload Video**: Încarcă videoclipuri în formate multiple (MP4, AVI, MOV, MKV, WEBM)
- **Tăiere Automată**: Taie video la 15 secunde, optimizat pentru Reels
- **Muzică Populară**: Bibliotecă integrată cu melodii trending
- **Subtitrări AI**: Generează subtitrări automat folosind OpenAI Whisper
- **Filtre & Efecte**: Multiple filtre profesionale (grayscale, sepia, vintage, dramatic, etc.)
- **Export MP4**: Descarcă video final în format optimizat
- **Dashboard**: Gestionează și vizualizează istoricul proiectelor

## 📁 Structura Proiectului

```
reels-editor/
├── app.js                 # Serverul principal Express
├── package.json           # Dependențe Node.js
├── .env.example          # Exemplu variabile de mediu
├── database/
│   └── init.js           # Inițializare bază de date SQLite
├── models/
│   ├── Project.js        # Model proiecte
│   └── Music.js          # Model bibliotecă muzică
├── routes/
│   ├── video.js          # Route-uri procesare video
│   ├── dashboard.js      # Route-uri dashboard
│   └── download.js       # Route-uri download
├── services/
│   ├── videoService.js   # Serviciu procesare video (FFmpeg)
│   └── subtitleService.js # Serviciu subtitrări (Whisper)
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       ├── app.js        # JavaScript pagina principală
│       ├── dashboard.js  # JavaScript dashboard
│       └── editor.js     # JavaScript editor
├── views/
│   ├── index.html        # Pagina principală
│   ├── dashboard.html    # Dashboard
│   └── editor.html       # Interfață editor
└── uploads/
    ├── videos/           # Video-uri încărcate
    ├── audio/            # Fișiere audio
    └── exports/          # Video-uri exportate
```

## 🚀 Instalare

### Cerințe Preliminabile

- **Node.js** (v16 sau mai recent)
- **FFmpeg** instalat pe sistem
- **OpenAI API Key** (pentru subtitrări)

### Pași de Instalare

1. **Clonează repository-ul** (sau copiază fișierele în directorul proiectului):
```bash
cd reels-editor
```

2. **Instalează dependențele**:
```bash
npm install
```

3. **Configurează variabilele de mediu**:
```bash
cp .env.example .env
```

Editează `.env` și adaugă cheia ta OpenAI:
```
OPENAI_API_KEY=sk-your-api-key-here
PORT=3000
NODE_ENV=development
```

4. **Inițializează baza de date**:
```bash
node database/init.js
```

5. **Pornește serverul**:
```bash
npm start
```

Sau pentru development cu auto-reload:
```bash
npm run dev
```

## 🌐 Utilizare

1. Deschide browser-ul și navighează la `http://localhost:3000`

2. **Încarcă un video**:
   - Trage și plasează sau click pentru selectare
   - Video-ul va fi procesat și salvat în proiect

3. **Editează video-ul**:
   - **Pasul 1**: Taie video la 15 secunde
   - **Pasul 2**: Generează subtitrări automate (opțional cu traducere)
   - **Pasul 3**: Aplică filtre și efecte dorite
   - **Pasul 4**: Adaugă muzică din bibliotecă
   - **Pasul 5**: Exportă video final în format MP4

4. **Dashboard**:
   - Vizualizează toate proiectele
   - Filtrează după status
   - Descarcă video-uri finalizate
   - Șterge proiecte vechi

## 🔧 API Endpoints

### Video Processing
- `POST /api/upload` - Upload video
- `POST /api/trim/:projectId` - Taie video
- `POST /api/subtitles/:projectId` - Generează subtitrări
- `POST /api/filters/:projectId` - Aplică filtre
- `POST /api/music/:projectId` - Adaugă muzică
- `POST /api/export/:projectId` - Export video final

### Dashboard
- `GET /api/dashboard` - Statistici și proiecte recente
- `GET /api/projects` - Lista toate proiectele
- `GET /api/projects/:id` - Detalii proiect
- `DELETE /api/projects/:id` - Șterge proiect

### Music Library
- `GET /api/music` - Bibliotecă muzică
- `POST /api/music` - Adaugă muzică nouă

### Download
- `GET /api/downloads/:projectId` - Descarcă video final

## 🎨 Filtre Disponibile

| Filtru | Descriere |
|--------|-----------|
| grayscale | Convertire în alb-negru |
| sepia | Efect vintage sepia |
| brightness | Ajustare luminozitate |
| contrast | Ajustare contrast |
| saturation | Ajustare saturație |
| blur | Efect de blur |
| sharpen | Ascuire imagine |
| vintage | Look retro |
| dramatic | Contrast dramatic |
| fade_in | Tranziție fade la început |
| fade_out | Tranziție fade la sfârșit |

## 📝 Formate Acceptate

- **Video**: MP4, AVI, MOV, MKV, WEBM
- **Audio**: MP3, WAV, AAC (pentru bibliotecă muzică)
- **Limită upload**: 100MB per fișier

## 🔑 Variabile de Mediu

| Variabilă | Descriere | Default |
|-----------|-----------|---------|
| `OPENAI_API_KEY` | Cheie API OpenAI pentru Whisper | - |
| `PORT` | Port server | 3000 |
| `NODE_ENV` | Mediu (development/production) | development |

## 🛠️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Procesare Video**: FFmpeg (fluent-ffmpeg)
- **Subtitrări AI**: OpenAI Whisper API
- **Bază de Date**: SQLite (better-sqlite3)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript

## ⚠️ Note Importante

1. **FFmpeg** trebuie să fie instalat pe sistem:
   - Ubuntu/Debian: `sudo apt-get install ffmpeg`
   - macOS: `brew install ffmpeg`
   - Windows: Descarcă de la [ffmpeg.org](https://ffmpeg.org/download.html)

2. **OpenAI API** necesită credit în cont pentru a folosi Whisper

3. **Spațiu de stocare**: Asigură-te că ai suficient spațiu pentru fișiere video temporare

## 📄 Licență

MIT License - liber de utilizat și modificat.

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rog să deschizi un issue sau pull request pentru îmbunătățiri.

## 📞 Suport

Pentru probleme sau întrebări, deschide un issue în repository.

---

**Creat cu ❤️ pentru creatori de conținut**
