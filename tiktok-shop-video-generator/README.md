# 🎬 TikTok Shop Video Generator

Aplicație web care creează automat videoclipuri pentru TikTok Shop folosind AI.

## ✨ Funcționalități

- **Extragere automată detalii produs**: Introduceți link-ul produsului TikTok Shop și aplicația extrage numele, prețul, descrierea și imaginile
- **Generare script AI**: OpenAI generează un script captivant pentru videoclip
- **Text-to-Speech**: ElevenLabs convertește scriptul în audio natural
- **Generare video**: FFmpeg combină imaginile cu audio și adaugă subtitrări
- **Dashboard**: Urmărește istoricul generărilor și statusul fiecărui videoclip
- **Export MP4**: Descarcă videoclipurile generate în format MP4

## 🏗️ Structura Proiectului

```
tiktok-shop-video-generator/
├── src/
│   ├── app.js                 # Aplicația principală Express
│   ├── routes/
│   │   ├── pages.js           # Route pentru pagini web
│   │   └── videos.js          # API routes pentru videoclipuri
│   ├── services/
│   │   ├── tiktokScraper.js   # Extragere date TikTok Shop
│   │   ├── scriptGenerator.js # Generare script OpenAI
│   │   ├── audioGenerator.js  # Generare audio ElevenLabs
│   │   └── videoGenerator.js  # Generare video FFmpeg
│   └── utils/
├── database/
│   └── init.js                # Inițializare SQLite
├── views/                     # Template-uri EJS
│   ├── dashboard.ejs
│   ├── generate.ejs
│   ├── video-detail.ejs
│   └── error.ejs
├── public/
│   ├── css/
│   │   └── style.css          # Stiluri CSS
│   └── js/
│       ├── dashboard.js       # JavaScript dashboard
│       ├── generate.js        # JavaScript generare
│       └── video-detail.js    # JavaScript detalii video
├── uploads/                   # Fișiere generate (audio, video)
├── .env.example               # Variabile de mediu exemplu
├── package.json
└── README.md
```

## 🚀 Instalare

### Cerințe preliminare

- Node.js 16+ 
- FFmpeg instalat pe sistem
- Conturi API: OpenAI, ElevenLabs

### Pași de instalare

1. **Clonează repository-ul**
```bash
cd tiktok-shop-video-generator
```

2. **Instalează dependențele**
```bash
npm install
```

3. **Configurează variabilele de mediu**
```bash
cp .env.example .env
```

Editează `.env` cu cheile tale API:
```env
OPENAI_API_KEY=sk-your-openai-api-key
ELEVENLABS_API_KEY=your-elevenlabs-api-key
PORT=3000
DATABASE_PATH=./database/tiktok_shop.db
```

4. **Verifică instalarea FFmpeg**
```bash
ffmpeg -version
```

Dacă nu este instalat:
- **Ubuntu/Debian**: `sudo apt-get install ffmpeg`
- **macOS**: `brew install ffmpeg`
- **Windows**: Descarcă de la [ffmpeg.org](https://ffmpeg.org/download.html)

5. **Pornește aplicația**
```bash
npm start
```

Sau pentru development:
```bash
npm run dev
```

6. **Accesează aplicația**
Deschide browser-ul la: `http://localhost:3000`

## 📖 Utilizare

1. **Generează un videoclip nou**
   - Navighează la `/generate`
   - Introdu link-ul produsului TikTok Shop
   - Apasă "Generează Videoclip"
   - Așteaptă procesarea (30-60 secunde)

2. **Vezi istoricul**
   - Dashboard-ul afișează toate videoclipurile generate
   - Status: Pending, Processing, Completed, Failed
   - Actualizare automată la fiecare 5 secunde

3. **Descarcă videoclipul**
   - Click pe "Vezi" pentru detalii
   - Butonul "Descarcă MP4" pentru export

## 🔌 API Endpoints

### POST `/api/videos/generate`
Creează un videoclip nou
```json
{
  "productUrl": "https://www.tiktok.com/shop/product/..."
}
```

### GET `/api/videos/list`
Obține lista tuturor videoclipurilor

### GET `/api/videos/:id`
Obține detalii despre un videoclip

### DELETE `/api/videos/:id`
Șterge un videoclip

## ⚙️ Configurare

### Variabile de mediu disponibile

| Variabilă | Descriere | Default |
|-----------|-----------|---------|
| `OPENAI_API_KEY` | Cheie API OpenAI | - |
| `ELEVENLABS_API_KEY` | Cheie API ElevenLabs | - |
| `ELEVENLABS_VOICE_ID` | ID voce ElevenLabs | `21m00Tcm4TlvDq8ikWAM` |
| `PORT` | Port server | `3000` |
| `DATABASE_PATH` | Cale bază de date | `./database/tiktok_shop.db` |
| `VIDEO_WIDTH` | Lățime video | `1080` |
| `VIDEO_HEIGHT` | Înălțime video | `1920` |
| `VIDEO_FPS` | FPS video | `30` |

## 🛠️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Bază de date**: SQLite (better-sqlite3)
- **Template engine**: EJS
- **AI Script**: OpenAI GPT-4
- **TTS**: ElevenLabs
- **Video processing**: FFmpeg (fluent-ffmpeg)
- **Frontend**: Vanilla JS + CSS

## 📝 Note Importante

1. **API Keys**: Această aplicație necesită conturi plătite pentru OpenAI și ElevenLabs
2. **FFmpeg**: Trebuie instalat separat pe sistemul gazdă
3. **TikTok Scraping**: Implementarea curentă este demonstrativă. Pentru producție, folosește API-ul oficial TikTok
4. **Stocare**: Fișierele video sunt stocate local în directorul `uploads/`

## 🐛 Troubleshooting

### Eroare: "FFmpeg not found"
```bash
# Verifică instalarea
which ffmpeg

# Instalează dacă lipsește
sudo apt-get install ffmpeg  # Linux
brew install ffmpeg          # macOS
```

### Eroare: "OpenAI API key invalid"
- Verifică cheia în `.env`
- Asigură-te că ai credit disponibil în contul OpenAI

### Eroare: "Cannot find module"
```bash
npm install
```

## 📄 Licență

MIT License

## 👨‍💻 Contribuție

Contribuțiile sunt binevenite! Te rog să deschizi un issue sau pull request.

---

**Creat cu ❤️ pentru creatorii de conținut TikTok Shop**
