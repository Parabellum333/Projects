# Shopify Multi-Platform Product Import App

O aplicație Shopify completă pentru importul de produse cu un singur click de pe multiple platforme de e-commerce.

## 🚀 Platforme Suportate

- **AliExpress** - Scraping avansat cu Puppeteer
- **Alibaba** - Extracție automată de date
- **Temu** - Support complet
- **Shein** - Import rapid
- **Amazon** - Extracție detalii produs
- **eBay** - Support multiplu

## ✨ Funcționalități Principale

### 1. Import cu Un Singur Click
- Lipește URL-ul produsului din orice platformă suportată
- Extragere automată: imagini, titlu, descriere, preț, variante
- Detectare automată a platformei din URL

### 2. Editare Înainte de Import
- Modificare titlu și descriere
- Setare markup preț (procentual)
- Selectare imagini dorite
- Gestionare variante (mărime, culoare)

### 3. Publicare în Shopify
- Publicare cu un singur click în magazinul tău
- Status activ sau draft
- Sincronizare automată a inventarului

### 4. Import în Lot (Bulk Import)
- Importă multiple produse simultan
- Introducere URL-uri multiple (unul per linie)
- Raport de succes/eroare pentru fiecare produs

### 5. Bibliotecă Locală de Produse
- Toate produsele importate sunt salvate local
- Istoric complet al importurilor
- Filtrare după platformă și status

### 6. Dashboard Admin
- Statistici în timp real
- Breakdown pe platforme
- Istoric activitate recentă
- Acțiuni rapide

## 🏗️ Arhitectură Tehnică

### Backend
- **Node.js** + **Express** - Server web
- **SQLite** (better-sqlite3) - Bază de date locală
- **EJS** - Templating pentru frontend

### Frontend
- **EJS Templates** - Renderizare server-side
- **CSS Custom** - Design modern și responsive
- **Vanilla JavaScript** - Interacțiuni client-side

### Autentificare
- **Shopify OAuth 2.0** - Conectare sigură la magazine
- **Express Session** - Gestionare sesiuni utilizator

### Web Scraping
- **Puppeteer** - Pentru site-uri cu JavaScript (AliExpress, Amazon)
- **Cheerio** - Pentru parsing HTML rapid
- **Axios** - Request-uri HTTP

### Integrări
- **Shopify API** (REST Admin API 2024-01)
- Rate limiting și retry logic
- Error handling robust

## 📁 Structura Fișierelor

```
shopify-multi-import-app/
├── app.js                      # Entry point aplicație
├── package.json                # Dependințe Node.js
├── .env.example                # Variabile de mediu
├── db/
│   └── init.js                 # Inițializare bază de date SQLite
├── models/
│   ├── Shop.js                 # Model magazin Shopify
│   ├── Product.js              # Model produs
│   └── ImportLog.js            # Model log importuri
├── services/
│   ├── BaseScraper.js          # Clasa de bază scraping
│   ├── AliExpressScraper.js    # Scraper AliExpress
│   ├── AmazonScraper.js        # Scraper Amazon
│   ├── GenericScraper.js       # Scraper generic (alte platforme)
│   ├── ScraperService.js       # Service orchestrator
│   └── ShopifyService.js       # Service Shopify API
├── routes/
│   ├── index.js                # Rute principale & auth
│   ├── import.js               # Rute import produse
│   └── admin.js                # Rute dashboard admin
├── views/
│   ├── index.ejs               # Landing page
│   ├── layouts/
│   │   └── main.ejs            # Layout principal
│   ├── partials/
│   │   ├── header.ejs          # Header comun
│   │   └── footer.ejs          # Footer comun
│   ├── auth/
│   │   └── shopify-login.ejs   # Login Shopify
│   └── admin/
│       ├── dashboard.ejs       # Dashboard principal
│       ├── products/
│       │   └── index.ejs       # Lista produse
│       └── ...
├── public/
│   ├── css/
│   │   └── style.css           # Stiluri CSS complete
│   └── js/
│       └── app.js              # JavaScript client-side
└── README.md                   # Acest fișier
```

## 🚀 Instalare și Configurare

### 1. Clone și Instalare Dependințe

```bash
cd shopify-multi-import-app
npm install
```

### 2. Configurare Variabile de Mediu

Copiază fișierul `.env.example` în `.env`:

```bash
cp .env.example .env
```

Editează `.env` cu datele tale:

```env
# Shopify API Configuration
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_products,write_products,read_inventory,write_inventory
SHOPIFY_HOST_NAME=localhost:3000

# App Configuration
APP_URL=http://localhost:3000
SESSION_SECRET=your_unique_secret_key_change_this

# Database
DATABASE_PATH=./db/shopify_import.db

# Puppeteer Configuration
PUPPETEER_HEADLESS=true
PUPPETEER_TIMEOUT=30000

# Scraping Configuration
REQUEST_TIMEOUT=15000
MAX_RETRIES=3
```

### 3. Obținere API Keys de la Shopify

1. Mergi la [Shopify Partners](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Configurează OAuth redirect URI: `http://localhost:3000/auth/shopify/callback`
4. Copiază API Key și API Secret în `.env`

### 4. Inițializare Bază de Date

```bash
npm run init-db
```

### 5. Pornire Aplicație

Development mode (cu auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

Aplicația va rula pe `http://localhost:3000`

## 📖 Utilizare

### 1. Conectare Magazin Shopify

1. Deschide aplicația în browser
2. Click pe "Connect Your Shopify Store"
3. Introdu domeniul magazinului tău (ex: `my-store.myshopify.com`)
4. Autorizează aplicația în Shopify

### 2. Import Produs Individual

1. Navighează la secțiunea "Products"
2. Click pe "+ Import New Product"
3. Alege tab-ul "Single URL"
4. Lipește URL-ul produsului
5. Click "Scrape Product"
6. Editează detaliile dacă este necesar
7. Click "Publish" pentru a publica în Shopify

### 3. Import în Lot

1. Click pe "+ Import New Product"
2. Alege tab-ul "Bulk Import"
3. Introdu URL-urile (unul per linie)
4. Click "Import All"
5. Așteaptă procesarea tuturor URL-urilor

### 4. Gestionare Produse

- **Filtrare**: După status (draft/active) sau platformă
- **Editare**: Click pe produs pentru a modifica detalii
- **Publicare**: Buton "Publish" pentru fiecare produs
- **Ștergere**: Funcționalitate disponibilă în dashboard

## 🗄️ Schema Bazei de Date

### Tabele Principale

**shops** - Magazine Shopify conectate
- id, shop_domain, access_token, scope, created_at, updated_at

**products** - Produse importate
- id, shop_id, source_platform, source_url, title, description, vendor, product_type, tags, status, shopify_product_id

**product_images** - Imagini produse
- id, product_id, url, position, alt, selected

**product_variants** - Variante produse
- id, product_id, title, option1, option2, option3, sku, price, compare_at_price, inventory_quantity

**import_logs** - Istoric importuri
- id, shop_id, product_id, action, status, message, shopify_product_id, created_at

## 🔒 Securitate

- OAuth 2.0 pentru autentificare Shopify
- Session secrets unice per instalație
- Input validation pe toate formurile
- SQL injection prevention (parametrized queries)
- XSS protection prin EJS escaping

## ⚠️ Limitări și Considerații

### Web Scraping
- Unele platforme pot bloca request-uri automate
- Structura HTML se poate schimba, necesitând actualizări
- Respectă termenii de serviciu ai fiecărei platforme

### Rate Limiting
- Shopify API are limite de request
- Aplicația implementează retry logic
- Recomandat: nu importa sute de produse simultan

### Performanță
- Puppeteer consumă memorie semnificativă
- Pentru volume mari, consideră queue system (Bull, Agenda)
- Cache rezultatele scraping-ului când este posibil

## 🛠️ Dezvoltare

### Adăugare Platformă Nouă

1. Creează un nou scraper în `services/`:
```javascript
const BaseScraper = require('./BaseScraper');

class NewPlatformScraper extends BaseScraper {
  async scrapeProduct(url) {
    // Implementare scraping specific platformei
  }
}

module.exports = NewPlatformScraper;
```

2. Înregistrează în `ScraperService.js`
3. Actualizează detecția platformei

### Testare

```bash
# Rulează în development mode
npm run dev

# Testează scraping individual
node -e "const s = require('./services/ScraperService'); s.scrapeProduct('URL')"
```

## 📝 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

1. Fork repository
2. Creează branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide Pull Request

## 📞 Support

Pentru probleme sau întrebări:
- Deschide un issue în repository
- Contactează dezvoltatorul

---

**Notă**: Această aplicație este destinată uzului propriu. Asigură-te că respecți termenii de serviciu ai platformelor de la care imporți produse și drepturile de autor ale imaginilor și descrierilor.
