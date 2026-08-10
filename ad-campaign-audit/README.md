# Ad Campaign Audit Tool

O aplicație web pentru auditarea campaniilor publicitare din Google Ads și Meta Ads.

## Funcționalități

- ✅ **Conectare la Google Ads API** - Extrage datele campaniilor din Google Ads
- ✅ **Conectare la Meta Ads API** - Extrage datele campaniilor din Facebook/Instagram Ads
- ✅ **Analiză performanță** - Cost, conversii, ROAS, CTR, CPC, CPA
- ✅ **Dashboard interactiv** - Vizualizare toate campaniile cu metrici cheie
- ✅ **Rapoarte PDF** - Generează rapoarte detaliate cu recomandări
- ✅ **Export CSV** - Descarcă datele campaniilor pentru analiză suplimentară
- ✅ **Recomandări AI** - Sugestii automate pentru optimizarea campaniilor
- ✅ **Filtrare platforme** - Vizualizează campaniile pe platforme separate

## Structura Proiectului

```
ad-campaign-audit/
├── app.js                 # Fișierul principal al aplicației
├── package.json           # Dependențe și configurație npm
├── .env.example          # Exemplu de variabile de mediu
├── database/
│   └── db.js             # Configurare SQLite
├── routes/
│   ├── index.js          # Rute pentru pagina principală
│   ├── campaigns.js      # Rute pentru campanii
│   ├── reports.js        # Rute pentru rapoarte
│   └── api.js            # Rute API (JSON, CSV export)
├── services/
│   ├── googleAdsService.js  # Serviciu Google Ads API
│   ├── metaAdsService.js    # Serviciu Meta Ads API
│   └── reportService.js     # Generare rapoarte PDF
├── views/
│   ├── index.ejs           # Pagina principală
│   ├── about.ejs           # Pagina despre
│   ├── error.ejs           # Pagina de eroare
│   ├── campaigns/
│   │   ├── index.ejs       # Dashboard campanii
│   │   └── detail.ejs      # Detalii campanie
│   └── reports/
│       └── index.ejs       # Rapoarte audit
├── public/
│   ├── css/
│   │   └── style.css       # Stiluri CSS
│   └── js/
│       └── main.js         # JavaScript frontend
└── reports/                # Rapoarte PDF generate
```

## Instalare

### 1. Clone sau navighează în directorul proiectului

```bash
cd /workspace/ad-campaign-audit
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează cu credențialele tale:

```bash
cp .env.example .env
```

Editează `.env` cu următoarele valori:

```env
# Google Ads API Configuration
GOOGLE_ADS_CLIENT_ID=your_google_ads_client_id
GOOGLE_ADS_CLIENT_SECRET=your_google_ads_client_secret
GOOGLE_ADS_DEVELOPER_TOKEN=your_google_ads_developer_token
GOOGLE_ADS_REFRESH_TOKEN=your_google_ads_refresh_token
GOOGLE_ADS_CUSTOMER_ID=your_google_ads_customer_id

# Meta Ads API Configuration
META_APP_ID=your_meta_app_id
META_APP_SECRET=your_meta_app_secret
META_ACCESS_TOKEN=your_meta_access_token
META_AD_ACCOUNT_ID=your_meta_ad_account_id

# Application Configuration
PORT=3000
SESSION_SECRET=your_session_secret_key_change_this_in_production
NODE_ENV=development

# Database
DATABASE_PATH=./database/audit.db
```

### 4. Pornește aplicația

```bash
npm start
```

Sau pentru development cu auto-reload:

```bash
npm run dev
```

Aplicația va fi disponibilă la `http://localhost:3000`

## Configurare API-uri

### Google Ads API

1. Accesează [Google Cloud Console](https://console.cloud.google.com/)
2. Creează un proiect nou sau selectează unul existent
3. Activează Google Ads API
4. Creează credențiale OAuth 2.0
5. Obține Developer Token din [Google Ads Manager](https://ads.google.com/)
6. Configurează token-urile în `.env`

### Meta Ads API

1. Accesează [Meta for Developers](https://developers.facebook.com/)
2. Creează o aplicație nouă
3. Adaugă produsul "Marketing API"
4. Generează Access Token cu permisiuni pentru ads_management
5. Obține Ad Account ID din Business Manager
6. Configurează valorile în `.env`

## Utilizare

### Dashboard Principal

- Navighează la `/campaigns` pentru a vedea toate campaniile
- Filtrează după platformă (Google Ads / Meta Ads)
- Vezi metrici agregate: cost total, conversii, ROAS mediu, CTR mediu

### Detalii Campanie

- Click pe "View" pentru orice campanie
- Vezi toate metricile de performanță
- Primești recomandări personalizate bazate pe performanță

### Rapoarte

- Accesează `/reports` pentru raportul de audit
- Descarcă raportul PDF cu `/reports/generate-pdf`
- Exportă datele CSV cu `/api/export/csv`

### API Endpoints

```
GET /api/campaigns        - Toate campaniile (JSON)
GET /api/dashboard        - Sumar dashboard (JSON)
GET /api/export/csv       - Exportă CSV
GET /reports/recommendations - Recomandări (JSON)
```

## Metrici Analizate

| Metrică | Descriere |
|---------|-----------|
| **Cost** | Bugetul cheltuit pe campanie |
| **Conversii** | Numărul de conversii track-uite |
| **ROAS** | Return on Ad Spend (Revenue / Cost) |
| **CTR** | Click-Through Rate (Clicks / Impressions) |
| **CPC** | Cost Per Click (Cost / Clicks) |
| **CPA** | Cost Per Acquisition (Cost / Conversions) |

## Recomandări Automate

Sistemul generează recomandări bazate pe:

- 🔴 **ROAS < 2x**: Campanii cu performanță scăzută
- 🟡 **CTR < 2%**: Creativitate care necesită îmbunătățire
- 💰 **Cheltuială mare cu conversii puține**: Optimizare audience
- 📊 **Comparație platforme**: Alocare buget optimă

## Tehnologii Utilizate

- **Backend**: Node.js + Express.js
- **Frontend**: EJS (Embedded JavaScript templates) + CSS
- **Baza de date**: SQLite
- **API-uri**: Google Ads API v15, Meta Marketing API v18
- **PDF Generation**: PDFKit
- **CSV Export**: csv-writer

## Screenshots

### Dashboard
![Dashboard](./screenshots/dashboard.png)

### Raport PDF
![Raport](./screenshots/report.png)

## Troubleshooting

### Eroare: "Failed to authenticate with Google Ads API"
- Verifică dacă Developer Token este valid
- Asigură-te că Refresh Token nu a expirat
- Verifică Customer ID să fie corect

### Eroare: "Failed to fetch Meta Ads campaigns"
- Verifică Access Token să aibă permisiunea `ads_management`
- Asigură-te că Ad Account ID este corect formatat (fără "act_" prefix în .env)
- Verifică dacă aplicația Meta este aprobată

### Datele afișate sunt mock data
Dacă nu ai configurat credențialele API, aplicația va folosi date demonstrative. Pentru date reale, configurează `.env` corect.

## Contribuție

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/nume-funcționalitate`)
3. Commit modificările (`git commit -m 'Adaugă funcționalitate X'`)
4. Push la branch (`git push origin feature/nume-funcționalitate`)
5. Deschide un Pull Request

## Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## Contact

Pentru întrebări sau suport, deschide un issue în repository.

---

**Notă**: Această aplicație este destinată utilizării în scopuri de audit și analiză. Asigură-te că ai permisiunile necesare pentru a accesa conturile de advertising.
