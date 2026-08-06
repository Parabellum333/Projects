# Sponsor Skip - Chrome Extension & Server

O aplicație web completă cu extensie Chrome pentru săritul peste segmente sponsorizate în videoclipuri YouTube.

## 🎯 Funcționalități

### Extensie Chrome
- **Sărire automată** a segmentelor sponsorizate în player-ul YouTube
- **Submitere de segmente** (start, end, category)
- **Sistem de votare** (upvote/downvote) pentru segmente
- **4 categorii**: sponsor, intro, outro, self-promo
- **Notificări vizuale** când există segmente de sărit

### Server Backend
- API REST pentru gestionarea segmentelor
- Bază de date SQLite pentru stocare persistentă
- Sistem de autentificare pentru admini
- Dashboard admin cu statistici și management

### Dashboard Admin
- Statistici în timp real
- Listă completă de segmente
- Ștergere segmente
- Filtrare pe categorii

## 📁 Structura Proiectului

```
sponsor-skip/
├── server/
│   ├── app.js              # Aplicația Express principală
│   ├── database.js         # Conexiune SQLite
│   ├── init-db.js          # Inițializare bază de date
│   ├── models/
│   │   ├── Segment.js      # Model segmente
│   │   └── Vote.js         # Model voturi
│   ├── routes/
│   │   ├── segments.js     # Rute segmente
│   │   ├── votes.js        # Rute voturi
│   │   ├── auth.js         # Autentificare
│   │   └── admin.js        # Rute admin
│   └── views/
│       └── admin.html      # Dashboard admin
├── chrome-extension/
│   ├── manifest.json       # Manifest V3
│   ├── popup.html          # Interfață popup
│   ├── scripts/
│   │   ├── background.js   # Service worker
│   │   ├── content.js      # Content script YouTube
│   │   └── popup.js        # Logică popup
│   ├── styles/
│   │   └── content.css     # Stiluri notificări
│   └── icons/              # Iconițe extensie
├── package.json
├── .env.example
└── README.md
```

## 🚀 Instalare

### 1. Clone și instalare dependințe

```bash
cd sponsor-skip
npm install
```

### 2. Configurare variabile de mediu

```bash
cp .env.example .env
```

Editează `.env` cu valorile dorite:
```
PORT=3000
NODE_ENV=development
DB_PATH=./server/database.sqlite
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

### 3. Inițializare bază de date

```bash
npm run init-db
```

### 4. Pornire server

```bash
npm start
# sau pentru development
npm run dev
```

Serverul va rula pe `http://localhost:3000`

## 📦 Instalare Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `chrome-extension/`
5. Extensia este acum instalată!

### Configurare URL Server

În fișierul `chrome-extension/scripts/background.js`, actualizează `API_BASE` cu URL-ul serverului tău:

```javascript
const API_BASE = 'http://localhost:3000/api';
// Sau pentru producție:
// const API_BASE = 'https://your-server.com/api';
```

## 📖 Utilizare

### Pentru Utilizatori

1. Navighează la un videoclip YouTube
2. Extensia va încărca automat segmentele disponibile
3. Videoclipul va sări automat peste segmentele marcate
4. Poți submita noi segmente din popup-ul extensiei
5. Poți vota segmentele existente (👍/👎)

### Pentru Admini

1. Accesează `http://localhost:3000/admin`
2. Loghează-te cu credențialele din `.env`
3. Vizualizează statisticile și segmentele
4. Șterge segmente spam sau incorecte

## 🔌 API Endpoints

### Segmente

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/segments/:videoId` | Obține segmente pentru un video |
| POST | `/api/segments` | Submitere segment nou |
| DELETE | `/api/segments/:id` | Ștergere segment (admin) |

### Voturi

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/votes` | Submitere vot |
| GET | `/api/votes/:segmentId` | Informații voturi segment |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Statistici dashboard |
| GET | `/api/admin/segments` | Listă toate segmentele |
| DELETE | `/api/admin/segments/:id` | Ștergere segment |

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login admin |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | User curent |

## 📝 Exemple API

### Submitere Segment

```bash
curl -X POST http://localhost:3000/api/segments \
  -H "Content-Type: application/json" \
  -d '{
    "videoId": "dQw4w9WgXcQ",
    "startTime": 30.5,
    "endTime": 45.0,
    "category": "sponsor"
  }'
```

### Obținere Segmente

```bash
curl http://localhost:3000/api/segments/dQw4w9WgXcQ
```

### Votare Segment

```bash
curl -X POST http://localhost:3000/api/votes \
  -H "Content-Type: application/json" \
  -d '{
    "segmentId": 1,
    "userId": "user123",
    "voteType": 1
  }'
```

## 🔧 Dezvoltare

### Run în development mode

```bash
npm run dev
```

Serverul va restarta automat la modificări.

### Resetare Bază de Date

```bash
rm server/database.sqlite
npm run init-db
```

## ⚠️ Note Importante

1. **Iconițe**: Trebuie să adaugi iconițe în folderul `chrome-extension/icons/`:
   - `icon16.png` (16x16)
   - `icon48.png` (48x48)
   - `icon128.png` (128x128)

2. **CORS**: Pentru producție, configurează CORS corespunzător în `server/app.js`

3. **Securitate**: În producție:
   - Folosește HTTPS
   - Schimbă parola default de admin
   - Implementează rate limiting
   - Folosește sesiuni persistente

4. **Manifest V3**: Extensia folosește Manifest V3 (cel mai recent standard Chrome)

## 🛠️ Tehnologii

- **Backend**: Node.js + Express
- **Bază de date**: SQLite (better-sqlite3)
- **Extensie**: Chrome Manifest V3
- **Frontend Admin**: HTML + CSS + Vanilla JS

## 📄 License

MIT
