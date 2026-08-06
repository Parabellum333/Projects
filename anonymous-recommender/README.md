# Anonymous Video Recommendations

O aplicație web cu extensie Chrome pentru recomandări anonime de videoclipuri. Utilizatorii pot trimite și vota recomandări fără a fi nevoie de cont, iar extensia înlocuiește recomandările personalizate de pe YouTube cu cele anonime.

## Funcționalități

### Backend (Node.js + Express + SQLite)
- API REST pentru gestionarea recomandărilor
- Sistem de votare (upvote/downvote)
- Autentificare JWT pentru admin
- Dashboard admin cu statistici
- Bază de date SQLite
- Logare evenimente pentru analytics

### Extensie Chrome (Manifest V3)
- Înlocuirea recomandărilor personalizate cu cele anonime
- Submitere rapidă de videoclipuri din YouTube
- Votare directă din extensie
- Popup cu recomandări random și top rated
- Content script integrat în YouTube

### Web Interface
- Pagină principală cu recomandări
- Formular submitere videoclipuri
- Login admin
- Dashboard cu statistici și management

## Structura Proiectului

```
anonymous-recommender/
├── backend/
│   ├── server.js           # Server principal Express
│   ├── models/
│   │   └── database.js     # Serviciu SQLite
│   ├── routes/
│   │   ├── auth.js         # Route autentificare
│   │   ├── recommendations.js  # Route recomandări
│   │   └── admin.js        # Route admin
│   ├── middleware/
│   │   └── auth.js         # Middleware JWT
│   ├── views/
│   │   ├── index.ejs       # Pagină principală
│   │   ├── login.ejs       # Login admin
│   │   └── dashboard.ejs   # Dashboard admin
│   ├── public/             # Fișiere statice
│   └── data/               # Baza de date SQLite
├── extension/
│   ├── manifest.json       # Configurație extensie (V3)
│   ├── scripts/
│   │   ├── background.js   # Service worker
│   │   └── content.js      # Content script YouTube
│   ├── popup/
│   │   ├── index.html      # UI popup
│   │   └── index.js        # Script popup
│   └── icons/              # Iconițe extensie
├── package.json
├── .env.example
└── README.md
```

## Instalare

### 1. Clone și instalare dependințe

```bash
cd anonymous-recommender
npm install
```

### 2. Configurare variabile de mediu

```bash
cp .env.example .env
```

Editează `.env` cu valorile tale:

```env
PORT=3000
NODE_ENV=development
DATABASE_PATH=./backend/data/recommendations.db
JWT_SECRET=your-super-secret-jwt-key-change-in-production
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=changeme123
CORS_ORIGIN=http://localhost:3000
```

### 3. Pornire server

```bash
npm start
# sau pentru development cu auto-reload
npm run dev
```

Serverul va rula pe `http://localhost:3000`

### 4. Instalare extensie Chrome

1. Deschide Chrome și mergi la `chrome://extensions/`
2. Activează "Developer mode" (colțul dreapta-sus)
3. Click pe "Load unpacked"
4. Selectează folderul `extension/`
5. Extensia este acum instalată

## Utilizare

### Web Interface

1. **Pagina Principală** (`http://localhost:3000`)
   - Vezi recomandări random
   - Vezi top recomandări
   - Submitere videoclipuri noi

2. **Admin Dashboard** (`http://localhost:3000/admin/login`)
   - Login cu email și parolă
   - Statistici generale
   - Management recomandări
   - Analytics

### Extensie Chrome

1. **Pe YouTube**:
   - Click pe butonul "🎲 Anonymous Recs" (dreapta-jos)
   - Vezi recomandări anonime
   - Submitere video curent
   - Votare recomandări

2. **Popup Extensie**:
   - Click pe iconița extensiei
   - Tab-uri: Random / Top Rated
   - Submitere video rapidă
   - Status server

## API Endpoints

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/recommendations/random` | Recomandări random |
| GET | `/api/recommendations/top` | Top recomandări |
| GET | `/api/recommendations/:id` | Detaliu recomandare |
| POST | `/api/recommendations/submit` | Submitere recomandare |
| POST | `/api/recommendations/:id/vote` | Votare (1/-1) |

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Înregistrare admin |
| POST | `/api/auth/login` | Login admin |

### Admin (necesită token JWT)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Statistici dashboard |
| GET | `/api/admin/analytics` | Analytics perioadă |
| GET | `/api/admin/recommendations` | Toate recomandările |
| DELETE | `/api/admin/recommendations/:id` | Dezactivare recomandare |

## Creare Primul Admin

Folosește endpoint-ul de register sau rulează acest script:

```javascript
// În consola browser-ului pe pagina de login
fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@example.com',
    password: 'YourPassword123'
  })
})
.then(r => r.json())
.then(console.log);
```

## Tehnologii Folosite

- **Backend**: Node.js, Express.js
- **Bază de date**: SQLite (better-sqlite3)
- **Auth**: JWT, bcryptjs
- **Template engine**: EJS
- **Extensie**: Chrome Manifest V3
- **Frontend**: Vanilla JavaScript, CSS

## Securitate

- Token JWT pentru autentificare admin
- Hash parole cu bcrypt
- Prevenire duplicate voting (per IP)
- CORS configurabil
- Input validation

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run in production mode
npm start
```

## Contribuție

1. Fork proiectul
2. Creează branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschide Pull Request

## License

MIT License

## Contact

Pentru întrebări sau sugestii, deschide un issue în repository.
