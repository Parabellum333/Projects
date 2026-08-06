# Clickbait Replacer - Extensie Chrome + Web App

O aplicație web și extensie Chrome pentru înlocuirea titlurilor clickbait de pe YouTube cu titluri alternative submit-uite de comunitate.

## Funcționalități

- **Extensie Chrome**: Preia videoclipurile din pagină și înlocuiește titlurile clickbait
- **Sistem de votare**: Comunitatea votează cele mai bune titluri alternative
- **Submit titluri**: Utilizatorii pot propune titluri alternative
- **Raportare**: Buton pentru raportarea titlurilor inadecvate
- **Dashboard Admin**: Interfață pentru moderarea conținutului

## Structura Proiectului

```
clickbait-replacer/
├── backend/
│   ├── app.js              # Server Express
│   ├── database.js         # Configurare SQLite
│   ├── routes/
│   │   ├── api.js          # API endpoints
│   │   └── admin.js        # Admin routes
│   ├── models/
│   │   └── Video.js        # Model video
│   ├── middleware/
│   │   └── auth.js         # Middleware autentificare
│   ├── public/
│   │   ├── css/            # Stiluri CSS
│   │   └── js/             # JavaScript client
│   └── views/              # Template-uri EJS
├── chrome-extension/
│   ├── manifest.json       # Manifest V3
│   ├── popup.html          # Interfață popup
│   ├── popup.js            # Logică popup
│   ├── content.js          # Content script
│   ├── background.js       # Service worker
│   └── icons/              # Iconițe extensie
├── .env.example
├── package.json
└── README.md
```

## Instalare

### 1. Backend

```bash
cd backend
npm install
cp ../.env.example .env
npm run migrate
npm start
```

Serverul va rula pe `http://localhost:3000`

### 2. Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează "Developer mode" (colțul dreapta-sus)
3. Apasă "Load unpacked"
4. Selectează folderul `chrome-extension`

## Utilizare

### Extensie Chrome

1. Instalează extensia în Chrome
2. Navighează pe YouTube
3. Extensia va prelua automat videoclipurile și va cere titluri alternative de la server
4. Titlurile clickbait vor fi înlocuite cu cele mai votate alternative

### Web App

- **Homepage**: `http://localhost:3000` - Vezi titluri populare
- **Submit**: `http://localhost:3000/submit` - Propune titluri alternative
- **Admin Dashboard**: `http://localhost:3000/admin` - Moderare (necesită autentificare)

## API Endpoints

### Public

- `GET /api/videos/:videoId` - Obține detalii video cu titluri alternative
- `POST /api/videos/:videoId/vote` - Votează un titlu alternativ
- `POST /api/videos/:videoId/report` - Raportează un titlu
- `POST /api/videos/:videoId/submit` - Submit un titlu alternativ

### Admin (necesită autentificare)

- `GET /admin/dashboard` - Dashboard moderare
- `POST /admin/videos/:id/approve` - Aprobă un titlu
- `POST /admin/videos/:id/reject` - Respinge un titlu
- `GET /admin/reports` - Vezi rapoarte

## Variabile de Mediu

Copiază `.env.example` în `.env` și completează valorile:

```
PORT=3000
DATABASE_PATH=./database.sqlite
ADMIN_EMAIL=admin@clickbait-replacer.com
ADMIN_PASSWORD=schimba_parola_la_prima_utilizare
SESSION_SECRET=genereaza_un_secret_unic_aici
```

## Tehnologii Folosite

- **Backend**: Node.js, Express.js
- **Bază de date**: SQLite3
- **Extensie Chrome**: Manifest V3
- **Frontend**: EJS, CSS vanilla, JavaScript

## Contribuție

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/nume-feature`)
3. Commit schimbările (`git commit -m 'Adaugă funcționalitate X'`)
4. Push pe branch (`git push origin feature/nume-feature`)
5. Deschide un Pull Request

## Licență

MIT License
