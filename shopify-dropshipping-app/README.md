# Shopify Dropshipping App

O aplicație Shopify pentru importul de produse dropshipping de pe AliExpress și alți furnizori, similară cu DSers/Spocket.

## 🚀 Funcționalități

- **Import Produse**: Importă produse de pe AliExpress folosind web scraping
- **Editare Produse**: Editează titlul, descrierea, prețul și imaginile înainte de publicare
- **Sincronizare Automată**: Actualizează automat prețurile și stocurile la intervale programate
- **Multi-Furnizor**: Suportă AliExpress, Alibaba, DHgate
- **Dashboard Admin**: Interfață completă pentru gestionarea produselor
- **Webhook-uri**: Integrare cu webhook-uri Shopify pentru actualizări în timp real
- **Istoric Importuri**: Urmărește toate acțiunile de import și sincronizare

## 📁 Structura Proiectului

```
shopify-dropshipping-app/
├── app.js                 # Punctul principal de intrare
├── package.json           # Dependențe Node.js
├── .env.example          # Variabile de mediu exemplu
├── config/               # Fișiere de configurare
├── middleware/           # Middleware (auth, etc.)
│   └── auth.js
├── models/               # Modele și servicii database
│   └── DatabaseService.js
├── routes/               # Rute Express
│   ├── auth.js          # Autentificare OAuth Shopify
│   ├── dashboard.js     # Dashboard și management produse
│   ├── settings.js      # Setări aplicație
│   └── webhooks.js      # Handler webhook-uri
├── services/             # Servicii externe
│   ├── ShopifyService.js        # API Shopify
│   ├── AliExpressScraperService.js # Scraping AliExpress
│   └── SyncService.js           # Sincronizare automată
├── views/                # Template-uri EJS
│   ├── layout.ejs
│   ├── auth/
│   │   └── install.ejs
│   └── dashboard/
│       ├── index.ejs
│       ├── edit-product.ejs
│       └── settings.ejs
├── public/               # Fișiere statice
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
└── data/                 # Baza de date SQLite (generată)
    └── database.sqlite
```

## 🛠️ Instalare

### 1. Clonează repository-ul

```bash
cd shopify-dropshipping-app
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env` cu credențialele tale Shopify:

```env
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_inventory,write_inventory,read_orders,write_orders

APP_URL=https://your-app-url.com
PORT=3000

DATABASE_PATH=./data/database.sqlite
SESSION_SECRET=your_session_secret_key_here
```

### 4. Creează baza de date

Baza de date SQLite va fi creată automat la prima rulare.

### 5. Pornește aplicația

```bash
# Development
npm run dev

# Production
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 🔐 Configurare Shopify

### 1. Creează o aplicație în Shopify Partner

1. Mergi la [Shopify Partners](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Configurează URL-urile:
   - **App URL**: `https://your-app-url.com`
   - **Allowed redirection URL(s)**: `https://your-app-url.com/auth/callback`

### 2. Obține credențialele API

După crearea aplicației, copiază:
- **API Key** → `SHOPIFY_API_KEY`
- **API Secret** → `SHOPIFY_API_SECRET`

### 3. Instalează aplicația într-un magazin

1. Accesează `https://your-app-url.com/auth?shop=your-store.myshopify.com`
2. Autorizează aplicația
3. Vei fi redirecționat către dashboard

## 📊 Utilizare

### Import Produse

1. Din dashboard, click pe **"Import Product"**
2. Introdu URL-ul produsului de pe AliExpress
3. Selectează furnizorul
4. Click pe **Import**

### Editare Produse

1. Navighează la produsele importate
2. Click pe **Edit** pentru a modifica:
   - Titlu și descriere
   - Preț și discount
   - Imagini
   - Tags și tip produs
3. Salvează modificările

### Publicare în Shopify

1. După editare, click pe **Push to Shopify**
2. Produsul va fi creat în magazinul tău Shopify
3. Statusul se va schimba în **Active**

### Sincronizare Automată

Aplicația rulează job-uri automate pentru:
- **La fiecare 6 ore**: Sincronizare prețuri și stocuri
- **Zilnic la 2 AM**: Sincronizare completă

Poți configura frecvența din **Settings**.

## 🗄️ Baza de Date

### Tabele

#### `shops`
- Magazinul Shopify conectat
- Token de acces OAuth

#### `products`
- Produse importate
- Informații despre preț, stoc, imagini
- Legătură cu sursa originală

#### `suppliers`
- Furnizori disponibili (AliExpress, Alibaba, DHgate)

#### `import_history`
- Istoricul tuturor acțiunilor de import/sincronizare

#### `settings`
- Setări per magazin (auto-update, markup, etc.)

## 🔌 API Endpoints

### Auth
- `GET /auth` - Pagină instalare
- `GET /auth?shop=...` - Inițiere OAuth
- `GET /auth/callback` - Callback OAuth
- `GET /auth/logout` - Deconectare

### Dashboard
- `GET /dashboard` - Dashboard principal
- `POST /dashboard/import` - Import produs
- `GET /dashboard/products/:id/edit` - Editare produs
- `POST /dashboard/products/:id/update` - Actualizare produs
- `POST /dashboard/products/:id/push` - Push în Shopify
- `DELETE /dashboard/products/:id` - Ștergere produs
- `POST /dashboard/products/:id/sync` - Sincronizare manuală

### Settings
- `GET /dashboard/settings` - Pagină setări
- `POST /dashboard/settings/update` - Actualizare setări

### Webhooks
- `POST /webhooks/shopify/:topic` - Handler webhook-uri Shopify

## ⚙️ Setări Disponibile

- **Auto-update Prices**: Actualizare automată prețuri de la furnizor
- **Auto-update Inventory**: Sincronizare automată stocuri
- **Price Markup Percentage**: Procent adăugat la prețul furnizorului (default: 30%)
- **Sync Frequency**: Frecvența sincronizărilor automate (1h, 3h, 6h, 12h, 24h)

## 🔒 Securitate

- Verificare HMAC pentru callback-uri OAuth
- Session-based authentication
- CSRF protection prin cookies
- Validare input în toate endpoint-urile

## 🧪 Testing

Pentru testing local fără Shopify real:

1. Folosește [ngrok](https://ngrok.com/) pentru expunere:
   ```bash
   ngrok http 3000
   ```

2. Actualizează `APP_URL` în `.env` cu URL-ul ngrok

3. Pentru demo fără scraping, poți mock-ui răspunsurile în `AliExpressScraperService`

## 📝 Note Importante

### Web Scraping
- Scraping-ul AliExpress poate fi blocat dacă faci prea multe request-uri
- Recomandat să folosești API-ul oficial AliExpress pentru producție
- Implementarea curentă este pentru scopuri demonstrative

### Rate Limiting
- Shopify API are limite de request-uri
- Aplicația implementează retry logic pentru erori de rate limit

### Producție
- Folosește HTTPS obligatoriu
- Setează `NODE_ENV=production`
- Schimbă `SESSION_SECRET` cu o valoare sigură
- Configurează logging corespunzător

## 🛠️ Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS custom
- **Database**: SQLite (better-sqlite3)
- **Autentificare**: Shopify OAuth 2.0
- **Scraping**: Puppeteer + Axios
- **Scheduling**: node-cron

## 📄 License

MIT

## 👨‍💻 Contribuție

Contribuțiile sunt bine venite! Te rog să deschizi un issue sau PR.

## 🆘 Support

Pentru probleme sau întrebări, deschide un issue în repository.
