# TikTok Shop Research Application

O aplicație web completă pentru cercetarea produselor din TikTok Shop.

## 🚀 Funcționalități

- **Conectare la TikTok Shop API** - Integrare cu API-ul oficial TikTok Shop
- **Căutare avansată de produse** - După categorie, țară, cuvinte cheie
- **Filtre multiple** - Preț, rating, număr de vânzări
- **Afișare metrici** - GMV, rate de conversie, preț, vânzări
- **Top 100 produse trending** - Cele mai populare produse
- **Analiză competitori** - Comparare cu produse similare
- **Export CSV** - Descărcare date pentru analiză ulterioară
- **Istoric căutări** - Salvat în baza de date SQLite
- **Salvare produse** - Bookmark la produsele favorite

## 📁 Structura Proiectului

```
tiktok-shop-research/
├── backend/
│   ├── config/
│   │   └── index.js              # Configurații aplicație
│   ├── models/
│   │   └── database.js           # Inițializare SQLite
│   ├── routes/
│   │   ├── pages.js              # Rute pagini frontend
│   │   └── products.js           # Rute API produse
│   ├── services/
│   │   └── tiktok-shop-service.js # Serviciu TikTok API
│   └── server.js                 # Server Express principal
├── frontend/
│   ├── views/
│   │   ├── index.ejs             # Pagina principală
│   │   ├── search.ejs            # Căutare produse
│   │   ├── trending.ejs          # Produse trending
│   │   ├── product-detail.ejs    # Detalii produs
│   │   ├── competitors.ejs       # Analiză competitori
│   │   ├── saved.ejs             # Produse salvate
│   │   ├── history.ejs           # Istoric căutări
│   │   └── error.ejs             # Pagină eroare
│   └── public/
│       ├── css/
│       │   └── style.css         # Stiluri CSS
│       └── js/
│           ├── main.js           # Funcții utilitare
│           ├── search.js         # Logică căutare
│           ├── trending.js       # Logică trending
│           ├── product-detail.js # Detalii produs
│           ├── competitors.js    # Analiză competitori
│           ├── saved.js          # Produse salvate
│           └── history.js        # Istoric
├── .env.example                  # Exemplu variabile de mediu
├── package.json                  # Dependințe Node.js
└── README.md                     # Acest fișier
```

## 🛠️ Instalare

### 1. Clonare și instalare dependințe

```bash
cd tiktok-shop-research
npm install
```

### 2. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env` și completați cu datele voastre:

```bash
cp .env.example .env
```

Editați `.env`:

```env
# TikTok Shop API Configuration
TIKTOK_APP_KEY=your_app_key_here
TIKTOK_APP_SECRET=your_app_secret_here
TIKTOK_ACCESS_TOKEN=your_access_token_here

# Server Configuration
PORT=3000
NODE_ENV=development

# Session Secret
SESSION_SECRET=your_session_secret_here

# Database Path
DATABASE_PATH=./backend/data/tiktok_shop.db
```

### 3. Inițializare bază de date

```bash
npm run init-db
```

### 4. Pornire aplicație

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 📖 Utilizare

### Căutare Produse

1. Accesați pagina `/search`
2. Completați filtrele dorite:
   - Cuvinte cheie
   - Categorie
   - Țară
   - Interval preț
   - Rating minim
   - Vânzări minime
3. Apăsați "Search Products"
4. Exportați rezultatele în CSV dacă doriți

### Produse Trending

1. Accesați pagina `/trending`
2. Selectați țara
3. Apăsați "Load Trending Products"
4. Vizualizați top 100 produse

### Analiză Competitori

1. Din orice pagină de produs, apăsați "Analyze"
2. Vizualizați analiza comparativă
3. Consultați poziționarea pe piață

### Salvare Produse

1. Apăsați butonul "Save" pe orice produs
2. Accesați `/saved` pentru a vedea produsele salvate
3. Exportați sau ștergeți produsele

## 🔌 TikTok Shop API

Pentru a utiliza API-ul TikTok Shop:

1. Înregistrați-vă ca developer pe [TikTok Shop Developer Portal](https://partner.tiktokshop.com/)
2. Creați o aplicație nouă
3. Obțineți App Key și App Secret
4. Generați un access token

**Notă:** Aplicația include date mock pentru demonstrație. Pentru funcționalitate completă, configurați credențialele TikTok Shop API.

## 🗄️ Baza de Date SQLite

Aplicația folosește SQLite pentru stocarea:

- **search_history** - Istoricul căutărilor
- **saved_products** - Produsele salvate de utilizatori
- **competitor_analysis** - Analizele competitorilor efectuate

Locația bazei de date: `backend/data/tiktok_shop.db`

## 📊 API Endpoints

### Products API

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| POST | `/api/products/search` | Căutare produse cu filtre |
| GET | `/api/products/trending` | Obținere produse trending |
| GET | `/api/products/product/:id` | Detalii produs |
| GET | `/api/products/product/:id/competitors` | Analiză competitori |
| POST | `/api/products/export` | Export CSV |
| POST | `/api/products/save` | Salvare produs |
| GET | `/api/products/saved` | Listează produse salvate |
| DELETE | `/api/products/saved/:id` | Ștergere produs salvat |
| GET | `/api/products/history` | Istoric căutări |

## 🎨 Tehnologii Folosite

- **Backend:** Node.js + Express
- **Frontend:** EJS + CSS
- **Bază de date:** SQLite
- **API Client:** Axios
- **Criptare:** Crypto-JS (pentru semnături TikTok API)

## 📝 License

MIT

## 👨‍💻 Contribuție

Contribuțiile sunt binevenite! Vă rugăm să creați un pull request sau să deschideți un issue pentru probleme sau îmbunătățiri.

---

**Notă:** Această aplicație este creată în scop educațional și de research. Asigurați-vă că respectați termenii și condițiile TikTok Shop atunci când utilizați API-ul lor.
