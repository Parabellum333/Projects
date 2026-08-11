# Shopify Dropshipping App - All-in-One Automation

O aplicație Shopify completă pentru automatizarea dropshipping-ului, similară cu AutoDS/DSers. Importă produse de pe AliExpress, Alibaba, Temu, Shein, monitorizează prețurile și stocurile, procesează comenzile automat și actualizează tracking-ul.

## 🚀 Funcționalități Complete

### Import & Produse
- **Import cu un click** din AliExpress, Alibaba, DHgate (extensibil pentru Temu, Shein)
- **Web scraping automat** pentru extragerea detaliilor produselor
- **Editare înainte de publicare** - titlu, descriere, preț, imagini
- **Multi-furnizor** - suport pentru mai mulți furnizori simultan

### Automatizare Prețuri & Stocuri
- **Monitorizare automată a prețurilor** - alerte când furnizorul schimbă prețul
- **Actualizare automată a stocului** în Shopify
- **Markup personalizabil** - procentaj implicit 30%
- **Sincronizare programată** la fiecare 6 ore sau configurabil

### Procesare Comenzi
- **Procesare automată a comenzilor** - trimite comanda la furnizor
- **Tracking automat** - actualizează statusul comenzii în Shopify
- **Fulfillment bulk** - procesează mai multe comenzi simultan
- **Note pentru furnizori** - instrucțiuni personalizate

### Dashboard Admin
- **Toate comenzile și statusul lor** într-o singură vedere
- **Statistici în timp real** - comenzi, venituri, profit
- **Istoric activitate** - toate importurile și sincronizările
- **Gestiune produse** - editează, șterge, push to Shopify

### Rapoarte & Analytics
- **Rapoarte lunare** cu profit, cheltuieli, comenzi procesate
- **Export CSV** pentru analiză externă
- **Breakdown pe activități** - importuri, sync-uri, fulfillments
- **Filtre pe perioadă** - personalizare date start/end

## 📁 Structura Completă de Fișiere

```
shopify-dropshipping-app/
├── app.js                          # Punctul principal de intrare
├── package.json                    # Dependențe Node.js
├── .env.example                    # Variabile de mediu exemplu
├── README.md                       # Documentație
│
├── middleware/
│   └── auth.js                     # Middleware autentificare OAuth
│
├── models/
│   └── DatabaseService.js          # Serviciu database SQLite
│
├── routes/
│   ├── auth.js                     # Autentificare OAuth Shopify
│   ├── dashboard.js                # Dashboard și management produse
│   ├── orders.js                   # Management comenzi și fulfillment
│   ├── reports.js                  # Rapoarte și analytics
│   ├── settings.js                 # Setări aplicație
│   └── webhooks.js                 # Handler webhook-uri Shopify
│
├── services/
│   ├── ShopifyService.js           # API Shopify (produse, inventory)
│   ├── OrderService.js             # API Shopify (comenzi, fulfillment)
│   ├── AliExpressScraperService.js # Scraping AliExpress
│   ├── SyncService.js              # Sincronizare programată
│   └── AutomationService.js        # Automatizare prețuri, stocuri, comenzi
│
├── views/
│   ├── layout.ejs                  # Template principal
│   ├── auth/
│   │   └── install.ejs             # Pagină instalare
│   └── dashboard/
│       ├── index.ejs               # Dashboard principal
│       ├── edit-product.ejs        # Editare produs
│       ├── settings.ejs            # Setări
│       ├── orders.ejs              # Management comenzi
│       └── reports.ejs             # Rapoarte
│
├── public/
│   ├── css/
│   │   └── style.css               # Stiluri CSS custom
│   └── js/
│       └── app.js                  # JavaScript frontend
│
└── data/
    └── database.sqlite             # Baza de date SQLite (generată)
```

## 🛠️ Instalare Pas cu Pas

### 1. Clonează și instalează dependențele

```bash
cd shopify-dropshipping-app
npm install
```

### 2. Configurează variabilele de mediu

```bash
cp .env.example .env
```

Editează `.env` cu credențialele tale:

```env
# Shopify API Credentials
SHOPIFY_API_KEY=your_shopify_api_key_here
SHOPIFY_API_SECRET=your_shopify_api_secret_here
SHOPIFY_SCOPES=read_products,write_products,read_inventory,write_inventory,read_orders,write_orders

# Application Configuration
APP_URL=http://localhost:3000
PORT=3000
NODE_ENV=development

# Database
DATABASE_PATH=./data/database.sqlite

# Session Secret (schimbă în producție!)
SESSION_SECRET=your_super_secret_session_key_change_this_in_production

# Scraping
SCRAPING_DELAY=2000
MAX_RETRIES=3

# Automation
AUTO_FULFILL_ORDERS=false
SYNC_INTERVAL_HOURS=6
```

### 3. Pornește aplicația

```bash
# Development
npm run dev

# Production
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 🔐 Configurare Shopify Partner

### 1. Creează aplicație în Shopify Partners

1. Mergi la [Shopify Partners](https://partners.shopify.com/)
2. Apps → Create app
3. Selectează "Public app" sau "Custom app"

### 2. Configurează URL-urile

- **App URL**: `https://your-domain.com` (sau ngrok pentru development)
- **Allowed redirection URL(s)**: 
  - `https://your-domain.com/auth/callback`
  - `http://localhost:3000/auth/callback` (development)

### 3. Setează permisiunile (Scopes)

```
read_products, write_products
read_inventory, write_inventory
read_orders, write_orders
read_shipping, write_shipping
```

### 4. Obține credențialele

După creare, copiază:
- **API Key** → `SHOPIFY_API_KEY`
- **API Secret** → `SHOPIFY_API_SECRET`

### 5. Instalează în magazin

Accesează:
```
http://localhost:3000/auth?shop=your-store.myshopify.com
```

Autorizează aplicația și vei fi redirecționat către dashboard.

## 📊 Utilizare Dashboard

### Import Produse

1. Click **"Import Product"** din dashboard
2. Introdu URL produs AliExpress: `https://www.aliexpress.com/item/12345.html`
3. Selectează furnizorul (AliExpress, Alibaba, DHgate)
4. Click **Import** - produsul este salvat ca draft

### Editare Produs

1. Navighează la produsele importate
2. Click **Edit** pentru a modifica:
   - Titlu și descriere optimizate SEO
   - Preț retail și compare-at price
   - Tags și product type
   - Imagini (reordonare)
3. Salvează modificările

### Publicare în Shopify

1. După editare, click **Push to Shopify**
2. Produsul este creat în Shopify cu status **Active**
3. Inventory și pricing sunt sincronizate automat

### Gestionare Comenzi

1. Navighează la **Orders** din meniu
2. Vezi toate comenzile cu statusul lor
3. Pentru comenzile cu produse dropshipping:
   - Click **Fulfill** 
   - Introdu tracking number de la furnizor
   - Selectează carrier (DHL, FedEx, China Post, etc.)
   - Customer este notificat automat

### Automatizare

Setările din **Settings** permit:

- **Auto-update Prices**: Actualizare automată când furnizorul schimbă prețul
- **Auto-update Inventory**: Sincronizare stocuri la fiecare 6 ore
- **Price Markup**: Procentaj adăugat la prețul furnizorului (default 30%)
- **Sync Frequency**: Interval sincronizare (1h, 3h, 6h, 12h, 24h)

### Rapoarte

1. Navighează la **Reports**
2. Selectează perioada (start/end date)
3. Vezi:
   - Total comenzi și venituri
   - Profit estimat
   - Produse importate
   - Comenzi fulfillate
4. Click **Export CSV** pentru download

## 🗄️ Baza de Date - Tabele

### `shops`
```sql
id, shop_domain, access_token, scope, created_at, updated_at, is_active
```

### `suppliers`
```sql
id, name, base_url, api_endpoint, is_active, created_at
```

### `products`
```sql
id, shop_id, supplier_id, source_product_id, source_url,
title, description, price, compare_price, cost_per_item,
sku, barcode, inventory_quantity, images, variants,
tags, vendor, product_type, status, shopify_product_id,
last_synced_at, created_at, updated_at
```

### `import_history`
```sql
id, shop_id, product_id, action, status, message, created_at
```

### `settings`
```sql
id, shop_id, setting_key, setting_value, updated_at
```

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/auth` | Pagină instalare |
| GET | `/auth?shop=...` | Inițiere OAuth flow |
| GET | `/auth/callback` | Callback OAuth Shopify |
| GET | `/auth/logout` | Deconectare |

### Dashboard & Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | Dashboard principal |
| POST | `/dashboard/import` | Import produs din URL |
| GET | `/dashboard/products/:id/edit` | Editare produs |
| POST | `/dashboard/products/:id/update` | Actualizare produs |
| POST | `/dashboard/products/:id/push` | Push to Shopify |
| DELETE | `/dashboard/products/:id` | Ștergere produs |
| POST | `/dashboard/products/:id/sync` | Sincronizare manuală |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard/orders` | Lista comenzi |
| GET | `/dashboard/orders/:id` | Detalii comandă |
| POST | `/dashboard/orders/:id/fulfill` | Fulfillment cu tracking |
| POST | `/dashboard/orders/:id/tracking` | Adaugă tracking |
| POST | `/dashboard/orders/:id/send-to-supplier` | Trimite la furnizor |
| POST | `/dashboard/orders/bulk-fulfill` | Bulk fulfillment |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard/reports` | Rapoarte dashboard |
| GET | `/dashboard/reports/monthly` | Sumar lunar JSON |
| GET | `/dashboard/reports/export` | Export CSV |

### Settings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard/settings` | Pagină setări |
| POST | `/dashboard/settings/update` | Actualizare setări |

### Webhooks
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/webhooks/shopify/:topic` | Handler webhook-uri |

## ⚙️ Job-uri Automate (Cron)

Aplicația rulează următoarele job-uri automate:

| Job | Schedule | Descriere |
|-----|----------|-----------|
| Price Monitoring | La fiecare 6 ore | Verifică schimbări prețuri la furnizori |
| Inventory Sync | La fiecare 6 ore | Sincronizează stocurile |
| Order Processing | La fiecare oră | Procesează comenzi neîndeplinite |
| Tracking Updates | La fiecare 4 ore | Actualizează tracking de la furnizori |
| Daily Report | Zilnic la midnight | Generează raport zilnic |

## 🔒 Securitate

- ✅ Verificare HMAC pentru callback-uri OAuth Shopify
- ✅ Session-based authentication cu cookies securizate
- ✅ CSRF protection prin express-session
- ✅ Validare input în toate endpoint-urile
- ✅ SQL injection prevention prin better-sqlite3 prepared statements

## 🧪 Testing Local

Pentru testing fără Shopify real:

```bash
# Instalează ngrok
npm install -g ngrok

# Rulează aplicația
npm start

# În alt terminal, expune portul
ngrok http 3000
```

Copiază URL-ul ngrok în `.env`:
```env
APP_URL=https://abc123.ngrok.io
```

Actualizează URL-ul în Shopify Partner Dashboard.

## 📝 Note Importante

### Web Scraping
- Scraping-ul AliExpress poate fi blocat la request-uri multiple
- Pentru producție, folosește API-ul oficial AliExpress
- Implementarea curentă este pentru scopuri demonstrative
- Respectă termenii de serviciu ai fiecărui furnizor

### Rate Limiting Shopify
- Shopify API are limite (2 requests/sec pentru REST)
- Aplicația gestionează erorile de rate limit automat
- Pentru volume mari, consideră GraphQL API

### Producție
- ✅ HTTPS obligatoriu
- ✅ NODE_ENV=production
- ✅ SESSION_SECRET puternic
- ✅ Logging corespunzător (winston/morgan)
- ✅ Backup regulat la baza de date

## 🛠️ Tech Stack

| Component | Tehnologie |
|-----------|------------|
| Backend | Node.js + Express |
| Frontend | EJS + CSS Custom |
| Database | SQLite (better-sqlite3) |
| Auth | Shopify OAuth 2.0 |
| Scraping | Puppeteer + Axios |
| Scheduling | node-cron |
| HTTP Client | Axios |

## 📄 License

MIT

## 👨‍💻 Contribuție

Contribuțiile sunt bine venite! Deschide un issue sau PR pentru:
- Suport pentru furnizori noi (Temu, Shein)
- Integrare API-uri oficiale
- Îmbunătățiri UI/UX
- Bug fixes

## 🆘 Support

Pentru probleme sau întrebări:
1. Verifică log-urile în consolă
2. Asigură-te că `.env` este configurat corect
3. Verifică permisiunile Shopify
4. Deschide un issue în repository

---

**Built with ❤️ for dropshippers**
