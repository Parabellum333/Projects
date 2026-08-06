# TikTok Ads Monitor

Aplicație web pentru monitorizarea și analiza reclamelor TikTok.

## 🚀 Funcționalități

- **Conectare la TikTok Ads Manager API** - Sincronizare automată a datelor din contul tău de advertising
- **Monitorizare Reclame Active** - Vizualizează toate reclamele active cu detalii complete
- **Informații Detaliate**:
  - Creative (imagini/video-uri)
  - Headline (titluri)
  - CTA (Call-to-Action buttons)
  - Estimated Spend (buget estimat)
- **Filtre Avansate**:
  - După țară
  - După industrie
  - După buget
- **Top Reclame** - Clasament al reclamelor după performanță (CTR, conversii, click-uri)
- **Analiză Competitori** - Monitorizează strategiile de advertising ale competitorilor
- **Export CSV** - Descarcă datele pentru analiză în Excel sau Google Sheets
- **Dashboard Analytics** - Grafice și trend-uri de performanță

## 📁 Structura Proiectului

```
tiktok-ads-monitor/
├── backend/
│   ├── config/          # Configurații
│   ├── middleware/      # Middleware Express
│   ├── models/          # Modele database
│   │   ├── database.js        # Inițializare SQLite
│   │   └── adRepository.js    # Operațiuni cu baza de date
│   ├── routes/          # Rute API
│   │   ├── index.js           # Rute principale
│   │   ├── ads.js             # Rute pentru reclame
│   │   ├── dashboard.js       # Rute pentru dashboard
│   │   ├── competitors.js     # Rute pentru competitori
│   │   └── export.js          # Rute pentru export
│   ├── services/        # Servicii externe
│   │   └── tiktokApiService.js # Integrare TikTok API
│   └── server.js        # Server Express
├── views/
│   ├── layouts/         # Layout-uri EJS
│   │   └── main.ejs
│   ├── pages/           # Pagini aplicație
│   │   ├── index.ejs
│   │   ├── dashboard.ejs
│   │   ├── ads.ejs
│   │   ├── top-ads.ejs
│   │   ├── competitors.ejs
│   │   ├── competitor-detail.ejs
│   │   ├── export.ejs
│   │   ├── settings.ejs
│   │   └── error.ejs
│   └── partials/        # Componente reutilizabile
│       └── header.ejs
├── public/
│   ├── css/
│   │   └── style.css    # Stiluri CSS
│   └── js/
│       └── app.js       # JavaScript frontend
├── database/            # Baza de date SQLite (generată automat)
├── .env.example         # Exemplu variabile de mediu
├── package.json
└── README.md
```

## 🛠️ Tehnologii Utilizate

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS + JavaScript Vanilla
- **Baza de Date**: SQLite
- **API Extern**: TikTok Ads Manager API v1.3
- **Chart Library**: Chart.js

## 📦 Instalare

### 1. Clonează repository-ul

```bash
cd tiktok-ads-monitor
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează cu datele tale:

```bash
cp .env.example .env
```

Editează `.env`:

```env
# TikTok API Configuration
TIKTOK_APP_ID=your_app_id
TIKTOK_APP_SECRET=your_app_secret
TIKTOK_ACCESS_TOKEN=your_access_token

# Server Configuration
PORT=3000
NODE_ENV=development

# Database
DATABASE_PATH=./database/ads_monitor.db

# Session Secret
SESSION_SECRET=your_session_secret_here
```

### 4. Obține acces la TikTok Ads API

1. Creează un cont pe [TikTok for Developers](https://developers.tiktok.com/)
2. Creează o aplicație nouă
3. Obține App ID și App Secret
4. Generează Access Token pentru Ads Manager API
5. Ai nevoie de Ad Account ID pentru a sincroniza reclame

### 5. Pornește aplicația

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Accesează aplicația la `http://localhost:3000`

## 📖 Utilizare

### Dashboard

- Vizualizează statistici generale despre reclame
- Vezi trend-uri de performanță (30 zile)
- Top 5 reclame după CTR
- Acțiuni rapide: sincronizare, export, analiză competitori

### Reclame

- Listează toate reclamele sincronizate
- Filtrează după țară, industrie, status, buget
- Șterge reclame individuale

### Top Reclame

- Clasament reclame după diverse metrici (CTR, conversii, click-uri, impresii, spend)
- Sortare dinamică
- Export în CSV

### Competitori

- Adaugă competitori noi (brand + TikTok Account ID)
- Analizează reclamele competitorilor
- Vizualizează detaliat reclamele fiecărui competitor

### Export

- Exportă toate reclamele (cu filtre opționale)
- Exportă top reclame
- Formate disponibile: CSV

### Setări

- Configurează credențialele TikTok API
- Setări pentru sincronizare automată
- Gestionare date (backup, import, ștergere)

## 🔌 API Endpoints

### Ads

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/ads` | Listă toate reclamele (cu filtre) |
| GET | `/api/ads/:adId` | Detaliu reclamă |
| GET | `/api/ads/top` | Top reclame după performanță |
| POST | `/api/ads/sync` | Sincronizează reclame din TikTok API |
| DELETE | `/api/ads/:adId` | Șterge o reclamă |

### Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Statistici dashboard |
| GET | `/api/dashboard/trends` | Trend-uri performanță |

### Competitors

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/competitors` | Listă competitori |
| POST | `/api/competitors` | Adaugă competitor |
| GET | `/api/competitors/:brandName/ads` | Reclame competitor |
| POST | `/api/competitors/:brandName/analyze` | Analizează competitor |

### Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/export/ads` | Exportă reclame în CSV |
| GET | `/api/export/top-ads` | Exportă top reclame în CSV |

## 🗄️ Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

### ads
- id, ad_id, campaign_id, ad_group_id, creative_id
- headline, text, cta
- image_url, video_url, landing_page_url
- country, industry, budget, estimated_spend
- impressions, clicks, ctr, conversions, cost_per_conversion
- status, start_date, end_date
- created_at, updated_at

### competitors
- id, brand_name, tiktok_account_id, industry, country
- tracked_since, is_active

### ad_performance_history
- id, ad_id, date, impressions, clicks, spend, conversions
- recorded_at

## 🔐 Securitate

- Nu stoca token-uri API în codul sursă
- Folosește variabile de mediu pentru date sensibile
- Implementează autentificare pentru acces la date sensibile (în producție)

## 🤝 Contribuție

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/FunctionalitateNoua`)
3. Commit modificările (`git commit -m 'Adaugă funcionalitate nouă'`)
4. Push la branch (`git push origin feature/FunctionalitateNoua`)
5. Deschide un Pull Request

## 📄 Licență

MIT License

## ⚠️ Disclaimer

Această aplicație este destinată exclusiv pentru uz educațional și de research. Asigură-te că respecți termenii și condițiile TikTok Ads Manager API atunci când utilizezi această aplicație.

## 📞 Suport

Pentru întrebări sau probleme, te rugăm să deschizi un issue în repository.
