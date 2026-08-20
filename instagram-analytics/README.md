# Instagram Analytics - Aplicație Web

O aplicație web pentru analiza performanței conturilor Instagram folosind Instagram Graph API.

## Funcționalități

- **Conectare la Instagram Graph API**: Autentificare și autorizare OAuth 2.0
- **Dashboard interactiv**: 
  - Reach (acoperire)
  - Impressions (impresii)
  - Engagement (interacțiuni)
  - Growth (creștere followers)
- **Rapoarte automate**: Generare rapoarte săptămânale/lunare în format PDF
- **Export date**: Descărcare date în format CSV
- **Comparație perioade**: Analiză comparativă cu perioada anterioară
- **Recomandări AI**: Sugestii pentru îmbunătățirea performanței

## Cerințe tehnice

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS + Chart.js
- **Baza de date**: SQLite
- **Integrări**: Instagram Graph API, PDFKit

## Instalare

1. Clonează repository-ul:
```bash
git clone <repository-url>
cd instagram-analytics
```

2. Instalează dependențele:
```bash
npm install
```

3. Configurează variabilele de mediu:
```bash
cp .env.example .env
```

4. Editează fișierul `.env` cu credențialele tale:
```
INSTAGRAM_APP_ID=your_app_id
INSTAGRAM_APP_SECRET=your_app_secret
INSTAGRAM_REDIRECT_URI=http://localhost:3000/auth/callback
NODE_ENV=development
PORT=3000
```

5. Pornește aplicația:
```bash
npm start
```

6. Accesează aplicația la: `http://localhost:3000`

## Structura proiectului

```
instagram-analytics/
├── app.js                 # Fișierul principal al aplicației
├── config/
│   └── database.js       # Configurare bază de date SQLite
├── middleware/
│   └── auth.js           # Middleware pentru autentificare
├── models/
│   ├── Account.js        # Model cont Instagram
│   ├── Insight.js        # Model insights/metrici
│   └── Report.js         # Model rapoarte
├── routes/
│   ├── index.js          # Rute principale
│   ├── auth.js           # Rute autentificare
│   ├── dashboard.js      # Rute dashboard
│   ├── reports.js        # Rute rapoarte
│   └── api.js            # Rute API
├── views/
│   ├── layouts/          # Layout-uri EJS
│   ├── partials/         # Componente reutilizabile
│   ├── index.ejs         # Pagina principală
│   ├── dashboard.ejs     # Dashboard
│   ├── login.ejs         # Login
│   └── reports.ejs       # Rapoarte
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── charts.js     # Configurare grafice Chart.js
├── .env.example          # Exemplu variabile de mediu
├── .gitignore
├── package.json
└── README.md
```

## Utilizare

### Conectarea contului Instagram

1. Apasă pe butonul "Connect with Instagram"
2. Autorizează aplicația să acceseze contul tău de Instagram Business
3. Vei fi redirecționat către dashboard

### Dashboard

Dashboard-ul afișează:
- Metrici principale (reach, impressions, engagement, followers)
- Grafice interactive cu evoluția în timp
- Comparație cu perioada anterioară
- Recomandări personalizate

### Generare rapoarte

1. Navighează la secțiunea "Reports"
2. Selectează perioada (săptămânal/lunar)
3. Apasă "Generate PDF Report"
4. Descarcă raportul generat

### Export date

1. Din dashboard, apasă "Export CSV"
2. Datele vor fi descărcate într-un fișier CSV

## API Instagram Graph

Pentru a utiliza această aplicație, ai nevoie de:

1. Un cont de Facebook Developer
2. O aplicație Facebook configurată
3. Un cont Instagram Business sau Creator
4. Permisiuni: instagram_basic, instagram_content_publish, pages_read_engagement

## Variabile de mediu

| Variabilă | Descriere |
|-----------|-----------|
| INSTAGRAM_APP_ID | App ID de la Facebook Developers |
| INSTAGRAM_APP_SECRET | App Secret de la Facebook Developers |
| INSTAGRAM_REDIRECT_URI | URL de callback pentru OAuth |
| NODE_ENV | development/production |
| PORT | Portul pe care rulează aplicația (default: 3000) |

## License

ISC

## Autor

Generat pentru analiză Instagram
