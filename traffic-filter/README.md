# Traffic Filter - Filtrare Trafic Sintetic

Aplicație web pentru detectarea și filtrarea traficului sintetic (botnet-uri, AI agents) din datele de marketing.

## 🎯 Funcționalități

- **Detectare Botnet-uri**: Identifică traffic provenit de la boți și scripturi automate
- **AI Agents Detection**: Recunoaște agenți AI care simulează comportament uman
- **Euristici Multiple**:
  - Timing between clicks (analiza intervalului dintre click-uri)
  - User Agent analysis (detectare pattern-uri cunoscute de boți)
  - Headless browser detection (WebDriver, PhantomJS, Puppeteer, etc.)
  - IP address analysis (detectare datacenter-e și proxy-uri)
- **Filtrare Date Sintetice**: Returnează doar semnale umane validate
- **Dashboard Interactiv**: Rapoarte vizuale cu distribuția traficului

## 🏗️ Structură Proiect

```
traffic-filter/
├── backend/
│   ├── database.js          # Conexiune SQLite
│   └── trafficFilter.js     # Motor de analiză trafic
├── public/
│   └── css/
│       └── style.css        # Stiluri dashboard
├── views/
│   ├── dashboard.ejs        # Pagina principală
│   └── test.ejs             # Pagină de testare
├── server.js                # Server Express
├── init-db.js               # Inițializare bază de date
├── package.json             # Dependințe
├── .env.example             # Exemplu variabile de mediu
└── README.md                # Documentație
```

## 🚀 Instalare

### 1. Clone și instalare dependințe

```bash
cd traffic-filter
npm install
```

### 2. Configurare variabile de mediu

```bash
cp .env.example .env
```

Editează `.env` dacă ai nevoie de configurații personalizate:

```env
PORT=3000
NODE_ENV=development
DB_PATH=./backend/traffic.db
```

### 3. Inițializare bază de date

```bash
npm run init-db
```

### 4. Pornire server

```bash
npm start
```

Accesează aplicația la: **http://localhost:3000**

## 📡 API Endpoints

### POST `/api/analyze`
Analizează o sesiune de trafic individuală.

**Request Body:**
```json
{
  "sessionId": "unique-session-id",
  "userAgent": "Mozilla/5.0...",
  "ipAddress": "192.168.1.1",
  "clickTimestamps": [1704067200000, 1704067200500, 1704067201200],
  "browserData": {
    "webdriver": false,
    "plugins": 5,
    "languages": ["ro-RO", "en-US"],
    "screenWidth": 1920,
    "screenHeight": 1080
  }
}
```

**Response:**
```json
{
  "success": true,
  "isBot": false,
  "humanSignal": true,
  "reasons": [],
  "confidence": 0,
  "sessionId": "unique-session-id"
}
```

### POST `/api/batch-analyze`
Analizează un lot de date de marketing.

**Request Body:**
```json
{
  "data": [
    { /* session 1 */ },
    { /* session 2 */ }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "results": [...],
  "report": {
    "totalTraffic": 100,
    "botTraffic": 25,
    "humanTraffic": 75,
    "botPercentage": "25.00",
    "humanPercentage": "75.00",
    "botReasons": {
      "rapid_clicks": 15,
      "known_bot_ua": 10
    }
  }
}
```

### GET `/api/human-signals`
Obține doar semnalele umane validate.

**Query Parameters:**
- `limit` (optional): Număr maxim de înregistrări (default: 100)

**Response:**
```json
{
  "success": true,
  "count": 50,
  "data": [...]
}
```

### GET `/api/report`
Generează raport detaliat al traficului.

**Response:**
```json
{
  "success": true,
  "report": {
    "totalTraffic": 100,
    "botTraffic": 25,
    "humanTraffic": 75,
    "botPercentage": "25.00",
    "humanPercentage": "75.00",
    "botReasons": {...},
    "timestamp": "2024-01-01T12:00:00.000Z"
  }
}
```

### DELETE `/api/clear-data`
Șterge toate datele din baza de date.

**Response:**
```json
{
  "success": true,
  "message": "Datele au fost șterse"
}
```

## 🔍 Euristici de Detectare

### 1. Rapid Clicks Detection
- Detectează click-uri cu interval < 100ms
- Peste 30% click-uri rapide = bot probabil

### 2. Uniform Timing Detection
- Analizează deviația standard a intervalelor
- Deviație prea mică (< 10% din medie) = timing artificial

### 3. Known Bot Patterns
- Googlebot, Bingbot, crawler, spider, scraper
- Selenium, Puppeteer, Playwright
- curl, wget, python-requests

### 4. Headless Browser Detection
- navigator.webdriver = true
- Zero plugins
- Fără limbi configurate
- Screen size zero

### 5. Datacenter IP Detection
- Range-uri cunoscute de datacenter-e
- Proxy-uri și servicii cloud

## 🧪 Testare

Accesează **http://localhost:3000/test** pentru a testa manual filtrarea.

Poți:
- Trimite date custom pentru analiză
- Încarcă exemple predefinite (uman, bot, headless)
- Vezi rezultatul în timp real

## 📊 Dashboard

Dashboard-ul afișează:
- Statistici totale (trafic uman vs bot)
- Grafic de distribuție
- Motive de detectare bot
- Tabel cu trafic recent
- Butoane de simulare trafic
- Listă endpoint-uri API

## 🛠️ Tehnologii

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Bază de date**: SQLite (better-sqlite3)
- **Utilitare**: dotenv, uuid

## 📝 Exemple de Utilizare

### Integrare în campanie de marketing

```javascript
// Colectează date din campanie
const campaignData = {
  sessionId: 'campaign-123',
  userAgent: req.headers['user-agent'],
  ipAddress: req.ip,
  clickTimestamps: userClicks,
  browserData: {
    webdriver: navigator.webdriver,
    plugins: navigator.plugins.length,
    languages: navigator.languages,
    screenWidth: screen.width,
    screenHeight: screen.height
  }
};

// Trimite pentru analiză
const response = await fetch('http://localhost:3000/api/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(campaignData)
});

const result = await response.json();

if (result.humanSignal) {
  // Procesează ca conversie validă
  trackConversion(campaignData.sessionId);
} else {
  // Ignoră sau marchează ca fraudulos
  logSuspiciousActivity(campaignData);
}
```

### Obținere raport zilnic

```javascript
// Obține raport complet
const report = await fetch('http://localhost:3000/api/report')
  .then(r => r.json());

console.log(`Trafic uman: ${report.report.humanPercentage}%`);
console.log(`Trafic bot: ${report.report.botPercentage}%`);
console.log(`Motive principale:`, report.report.botReasons);
```

## 🔐 Securitate

- Datele sunt stocate local în SQLite
- Nu se transmit date către servicii externe
- Poate fi rulat în mediul tău privat

## 📄 License

MIT License - liber pentru utilizare comercială și personală.

## 👨‍💻 Autor

Generat pentru filtrare trafic sintetic în campanii de marketing digital.
