# Shopify Fast Shipping Supplier Finder

O aplicație Shopify pentru găsirea furnizorilor cu livrare rapidă din depozite US, EU și UK.

## 🚀 Funcționalități

- **Căutare produse**: Introduceți numele produsului sau URL AliExpress
- **Filtrare după locație**: Selectați depozite din US, EU sau UK
- **Comparare furnizori**: Comparați până la 5 furnizori side-by-side
- **Scor de încredere**: Fiecare furnizor are un scor calculat automat
- **Import direct**: Importați produse direct în magazinul Shopify
- **Dashboard admin**: Urmăriți istoricul căutărilor și furnizorii preferați
- **Autentificare OAuth**: Conectare securizată prin Shopify OAuth 2.0

## 📁 Structura Proiectului

```
shopify-fast-shipping-app/
├── app.js                 # Punctul de intrare al aplicației
├── package.json           # Dependențe Node.js
├── .env.example          # Variabile de mediu (exemplu)
├── config/
│   └── database.js       # Configurare SQLite
├── models/
│   ├── User.js           # Model utilizator
│   ├── SearchHistory.js  # Model istoric căutări
│   ├── FavoriteSupplier.js # Model furnizori preferați
│   └── ImportedProduct.js # Model produse importate
├── routes/
│   ├── auth.js           # Rute autentificare
│   ├── api.js            # Rute API (căutare, import)
│   └── admin.js          # Rute dashboard admin
├── services/
│   ├── ShopifyService.js # Integrare Shopify API
│   └── SupplierService.js # Căutare furnizori
├── views/
│   ├── layout.ejs        # Layout principal
│   ├── index.ejs         # Pagina de căutare
│   ├── auth.ejs          # Pagina de autentificare
│   ├── error.ejs         # Pagina de eroare
│   └── admin/
│       ├── dashboard.ejs # Dashboard principal
│       ├── searches.ejs  # Istoric căutări
│       ├── favorites.ejs # Furnizori preferați
│       └── imports.ejs   # Produse importate
└── public/
    ├── css/
    │   └── style.css     # Stiluri CSS
    └── js/
        └── app.js        # JavaScript frontend
```

## 🛠️ Instalare

### 1. Clonare și instalare dependențe

```bash
cd shopify-fast-shipping-app
npm install
```

### 2. Configurare variabile de mediu

Copiați `.env.example` în `.env` și completați valorile:

```bash
cp .env.example .env
```

Editați `.env`:

```env
# Shopify App Configuration
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders
SHOPIFY_HOST_NAME=localhost:3000

# Database
DATABASE_PATH=./database.sqlite

# Session Secret
SESSION_SECRET=your_session_secret_here_change_in_production

# App Environment
NODE_ENV=development
PORT=3000
```

### 3. Creare aplicație Shopify

1. Mergeți la [Shopify Partners](https://partners.shopify.com/)
2. Creați o nouă aplicație
3. Configurați URL-urile:
   - **App URL**: `http://localhost:3000`
   - **Redirect URL**: `http://localhost:3000/auth/callback`
4. Copiați API Key și API Secret în `.env`

### 4. Pornire aplicație

```bash
# Development
npm run dev

# Production
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 🎯 Utilizare

### 1. Conectare la Shopify

- Deschideți aplicația în browser
- Introduceți domeniul magazinului Shopify (ex: `my-store.myshopify.com`)
- Autorizați aplicația să acceseze magazinul

### 2. Căutare produse

- Introduceți numele produsului sau URL AliExpress
- Selectați locațiile depozitelor dorite (US, EU, UK)
- Faceți clic pe "Search Suppliers"

### 3. Comparare furnizori

- Bifați casetele "Compare" pentru produsele dorite (maxim 5)
- Faceți clic pe butonul "Compare Selected"
- Vizualizați tabelul comparativ cu toate detaliile

### 4. Import produse

- Faceți clic pe "Import to Shopify" pentru produsul dorit
- Confirmați importul
- Produsul va fi creat ca draft în magazinul Shopify

### 5. Dashboard Admin

- **Dashboard**: Vizualizare statistici și activitate recentă
- **Search History**: Istoricul tuturor căutărilor
- **Favorites**: Furnizori marcați ca preferați
- **Imports**: Lista produselor importate

## 🔌 Integrări Suportate

Aplicația este concepută să se integreze cu:

- **Spocket** - Furnizori US/EU
- **Zendrop** - Dropshipping rapid
- **CJdropshipping** - Furnizori globali
- **AliExpress** - Scraping URL-uri
- **SaleHoo** - Director furnizori

*Notă: În prezent, aplicația folosește date mock pentru demonstrație. Pentru integrări reale, adăugați cheile API în `.env` și implementați apelurile specifice în `SupplierService.js`.*

## 🏗️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Bază de date**: SQLite
- **Autentificare**: Shopify OAuth 2.0
- **API**: Shopify REST API (2024-01)

## 📝 Scor de Încredere

Scorul de încredere este calculat pe baza:

- Reputația furnizorului (base score)
- Numărul de review-uri
- Ani în business
- Rata de răspuns

Intervale scor:
- **90-100**: Excelent (verde)
- **80-89**: Foarte bun (verde deschis)
- **70-79**: Bun (galben)
- **60-69**: Mediu (portocaliu)
- **0-59**: Slab (roșu)

## 🔒 Securitate

- Autentificare OAuth 2.0 prin Shopify
- Sesii stocate în SQLite cu criptare
- Validare input utilizator
- Protection CSRF pe formulare

## 📄 License

MIT

## 👨‍💻 Dezvoltare

### Adăugare furnizor nou

1. Extindeți lista `this.suppliers` în `services/SupplierService.js`
2. Implementați metoda `searchViaApi()` pentru API-ul furnizorului
3. Adăugați cheia API în `.env`

### Personalizare stiluri

Editați `public/css/style.css` pentru a modifica aspectul aplicației.

## 🐛 Troubleshooting

### Eroare la autentificare
- Verificați dacă API Key și Secret sunt corecte în `.env`
- Asigurați-vă că Redirect URL este configurat corect în Shopify Partners

### Eroare la import produse
- Verificați scope-urile aplicației în Shopify Partners
- Asigurați-vă că token-ul de acces este valid

### Baza de date coruptă
- Ștergeți fișierul `database.sqlite`
- Reporniți aplicația pentru a recrea tabelele

## 📞 Support

Pentru suport sau întrebări, creați un issue în repository.

---

Creat cu ❤️ pentru dropshippingeri
