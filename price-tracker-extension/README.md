# Price Tracker & Cashback Extension

O extensie Chrome completă pentru urmărirea prețurilor produselor și găsirea ofertelor cashback disponibile.

## 📋 Funcționalități

- **Urmărire prețuri**: Monitorizează prețurile produselor și te alertează când scad
- **Cashback automat**: Afișează oferte cashback disponibile pentru produsul curent
- **Istoric prețuri**: Vizualizează evoluția prețurilor pentru fiecare produs
- **Listă de produse urmărite**: Gestionează toate produsele pe care le monitorizezi
- **Notificări**: Primești alerte când prețul scade sub pragul dorit
- **Integrare API**: Conectare cu API-uri de cashback (Rakuten, CJ Affiliate, 2Performant)

## 🏗️ Structură Proiect

```
price-tracker-extension/
├── extension/                    # Extensia Chrome
│   ├── manifest.json            # Configurare extensie (Manifest V3)
│   ├── scripts/
│   │   ├── background.js        # Service worker backend
│   │   ├── content.js           # Content script pentru pagini
│   │   └── popup.js             # Logică interfață popup
│   ├── styles/
│   │   └── popup.css            # Stiluri interfață
│   ├── popup/
│   │   └── popup.html           # Interfață principală
│   └── icons/                   # Iconițe extensie
│
└── backend/                      # Server Node.js
    ├── server.js                # Punct de intrare Express
    ├── package.json             # Dependențe Node.js
    ├── .env.example             # Variabile de mediu
    ├── models/
    │   └── database.js          # Serviciu SQLite
    ├── routes/
    │   ├── products.js          # Route produse
    │   └── cashback.js          # Route cashback
    ├── services/
    │   ├── scraperService.js    # Web scraping prețuri
    │   └── cashbackService.js   # Integrare API cashback
    └── data/
        └── prices.db            # Baza de date SQLite
```

## 🚀 Instalare

### 1. Backend

```bash
cd backend

# Copiază fișierul de configurare
cp .env.example .env

# Instalează dependențele
npm install

# Pornește serverul
npm start
# sau pentru development cu auto-reload
npm run dev
```

Serverul va rula pe `http://localhost:3001`

### 2. Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează "Developer mode" (colțul dreapta-sus)
3. Click pe "Load unpacked"
4. Selectează folderul `extension/`
5. Extensia este acum instalată!

## ⚙️ Configurare

### Variabile de mediu (.env)

```env
# Server
PORT=3001
NODE_ENV=development

# Database
DATABASE_PATH=./data/prices.db

# API Keys Cashback
RAKUTEN_API_KEY=your_key_here
CJ_AFFILIATE_API_KEY=your_key_here

# Scraping
USER_AGENT=Mozilla/5.0...
REQUEST_TIMEOUT=5000
```

## 📖 Utilizare

### Adăugare produs

1. Navighează pe o pagină de produs (eMag, Altex, Elefant, etc.)
2. Widget-ul extensiei apare automat în colțul dreapta-jos
3. Click pe "Urmărește prețul"
4. Produsul este salvat în lista ta

### Verificare produse urmărite

1. Click pe iconița extensiei în browser
2. Tab-ul "Produse Urmărite" afișează toate produsele
3. Poți vedea prețul curent și istoricul

### Istoric prețuri

1. În popup, mergi la tab-ul "Istoric"
2. Selectează un produs din dropdown
3. Vezi evoluția prețurilor în timp

### Oferte Cashback

1. Pe o pagină de produs, click pe "Vezi cashback"
2. Se afișează toate ofertele disponibile
3. Ratele sunt sortate descrescător

## 🔌 API Backend

### Endpoint-uri disponibile

#### Produse
```
GET    /api/products              - Listă toate produsele
GET    /api/products/:id          - Detalii produs
GET    /api/products/:id/price    - Verifică preț curent
GET    /api/products/:id/history  - Istoric prețuri
POST   /api/products              - Adaugă produs nou
DELETE /api/products/:id          - Șterge produs
POST   /api/products/extract      - Extrage info din URL
```

#### Cashback
```
POST /api/cashback/offers         - Oferte pentru URL
GET  /api/cashback/providers      - Lista provideri
GET  /api/cashback/top-offers     - Cele mai bune oferte
GET  /api/cashback/check/:domain  - Verifică domeniu
```

### Exemplu request

```bash
# Adaugă un produs
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "id": "prod_123",
    "name": "Laptop Gaming",
    "url": "https://example.com/laptop",
    "currentPrice": 4500,
    "targetPrice": 4000
  }'

# Obține oferte cashback
curl -X POST http://localhost:3001/api/cashback/offers \
  -H "Content-Type: application/json" \
  -d '{"url": "https://emag.ro/product"}'
```

## 🛠️ Tehnologii Folosite

### Extensie Chrome
- Manifest V3
- Chrome Storage API
- Chrome Alarms API
- Chrome Notifications API
- Vanilla JavaScript

### Backend
- Node.js + Express
- SQLite (better-sqlite3)
- Axios (HTTP requests)
- Cheerio (HTML parsing)
- node-cron (task-uri programate)

## 📝 Magazine Suportate

Extensia funcționează cu majoritatea magazinelor online, cu suport optimizat pentru:

- eMAG
- Altex
- Elefant
- Libris
- Dedeman
- Flanco
- Notino
- Zooplus

## 🔔 Notificări

Extensia trimite notificări când:
- Prețul unui produs scade
- Prețul atinge pragul țintă setat
- O nouă ofertă cashback devine disponibilă

## 📊 Task-uri Programate

Backend-ul rulează automat:

- **La fiecare 30 minute**: Verifică prețurile tuturor produselor
- **Zilnic la 02:00**: Actualizează ofertele cashback

## 🔐 Confidențialitate

- Datele sunt stocate local în Chrome Storage și SQLite
- Nu se colectează date personale
- API-urile externe sunt apelate doar pentru funcționalități specifice

## 🤝 Contribuție

1. Fork proiectul
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add AmazingFeature'`)
4. Push pe branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📄 Licență

Acest proiect este open-source și disponibil sub licență MIT.

## 🆘 Suport

Pentru probleme sau întrebări:
1. Verifică secțiunea de Issues pe GitHub
2. Asigură-te că backend-ul rulează corect
3. Verifică consolele pentru erori (Chrome DevTools)

---

**Dezvoltat cu ❤️ pentru cumpărători inteligenți**
