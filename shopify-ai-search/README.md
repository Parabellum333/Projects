# Shopify AI Search Pro

O aplicație Shopify pentru căutare avansată cu AI, similară cu Searchspring sau Boost AI Search & Discovery.

## 🚀 Funcționalități

- **Căutare Full-Text cu FTS5**: Motor de căutare rapid bazat pe SQLite FTS5
- **Autocomplete Instantaneu**: Sugestii de produse în timp ce tastezi
- **Corectare Ortografică**: Corectează automat greșelile comune
- **Filtre Avansate**: Filtrează după preț, disponibilitate, tip produs, vendor
- **Prioritizare Produse**: Setează priorități pentru produse importante
- **Analytics**: Urmărește căutările populare
- **Widget Injectabil**: Se integrează automat prin ScriptTag API

## 📁 Structura Proiectului

```
shopify-ai-search/
├── app.js                 # Punctul principal de intrare
├── package.json           # Dependențe Node.js
├── .env.example          # Variabile de mediu exemplu
├── config/
│   └── config.js         # Configurație aplicație
├── controllers/          # Controllere (opțional)
├── middleware/
│   └── auth.js           # Middleware autentificare Shopify
├── models/
│   └── database.js       # Model SQLite cu FTS5
├── routes/
│   ├── auth.js           # Rute autentificare OAuth
│   ├── admin.js          # Rute dashboard admin
│   ├── api.js            # API search & suggestions
│   └── widget.js         # Widget JavaScript
├── services/
│   ├── productService.js # Logică business produse
│   └── shopifyService.js # Integrare Shopify API
├── public/
│   ├── css/
│   │   ├── admin.css     # Stiluri dashboard
│   │   └── auth.css      # Stiluri pagină auth
│   └── js/
│       ├── admin.js      # JavaScript admin
│       └── search-widget.js # Widget căutare frontend
└── views/
    ├── layout.ejs        # Layout principal
    ├── error.ejs         # Pagină eroare
    ├── auth/
    │   └── start.ejs     # Pagină instalare
    ├── admin/
    │   ├── dashboard.ejs # Dashboard principal
    │   └── products.ejs  # Lista produse
    └── partials/
        └── header.ejs    # Header comun
```

## 🛠️ Instalare

### 1. Clone și dependințe

```bash
cd shopify-ai-search
npm install
```

### 2. Configurare variabile de mediu

```bash
cp .env.example .env
```

Editează `.env` cu datele tale:

```env
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_script_tags,write_script_tags
HOST=https://your-ngrok-url.ngrok.io
PORT=3000
SESSION_SECRET=your_secret_key
DATABASE_PATH=./data/search_index.db
```

### 3. Obține credențiale Shopify

1. Mergi la [Shopify Partners](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Configurează URL-urile:
   - App URL: `https://your-ngrok-url.ngrok.io`
   - Allowed redirection URL(s): `https://your-ngrok-url.ngrok.io/auth/callback`
4. Copiază API Key și API Secret în `.env`

### 4. Pornire server dezvoltare

```bash
# Cu nodemon (recomandat pentru development)
npm run dev

# Sau direct
npm start
```

### 5. Expune serverul local (ngrok)

```bash
ngrok http 3000
```

Copiază URL-ul ngrok în `.env` la `HOST`.

## 🎯 Utilizare

### Instalare în Magazin Shopify

1. Deschide `https://your-ngrok-url.ngrok.io/auth`
2. Introdu domeniul magazinului tău (ex: `my-store.myshopify.com`)
3. Autorizează aplicația
4. Apasă "Index Products Now" pentru a importa produsele
5. Instalează widget-ul apăsând "Install Widget"

### Dashboard Admin

După instalare, accesează `/admin/dashboard` pentru:

- **Vizualizare statistici**: Număr produse indexate, căutări populare
- **Indexare produse**: Importă produse din Shopify
- **Gestiune prioriăți**: Setează priorități pentru produse
- **Install/Remove Widget**: Activează/dezactivează widget-ul de căutare

### Widget Căutare

Widget-ul se injectează automat în toate paginile magazinului și:

- Înlocuiește bara de căutare default
- Afișează sugestii în timp real
- Deschide overlay cu rezultate la submit
- Oferă filtre după preț și disponibilitate
- Corectează automat greșelile ortografice

## 🔌 API Endpoints

### Search
```
GET /api/search?q=query&minPrice=10&maxPrice=100&available=true
```

### Autocomplete
```
GET /api/suggest?q=query&limit=10
```

### Spell Check
```
GET /api/spell-check?q=iphon
```

### Filters
```
GET /api/filters
```

## 🗄️ Baza de Date

Aplicația folosește SQLite cu extensia FTS5 pentru căutare full-text:

- **products**: Tabel principal cu datele produselor
- **products_fts**: Virtual table FTS5 pentru căutare rapidă
- **spell_corrections**: Dicionar de corecturi ortografice
- **search_analytics**: Istoric căutări pentru analytics

### Trigger-e Automate

Baza de date include trigger-e care mențin indexul FTS sincronizat automat la INSERT/UPDATE/DELETE.

## 🔐 Securitate

- OAuth 2.0 pentru autentificare Shopify
- Session-based authentication
- CSRF protection prin express-session
- Input sanitization în toate query-urile

## 📊 Analytics

Aplicația ține evidența:

- Căutărilor efectuate
- Numărului de rezultate
- Produselor click-uited
- Domeniului magazinului

Aceste date sunt disponibile în dashboard pentru optimizarea căutării.

## 🧩 Integrare Manuală (Opțional)

Dacă nu dorești să folosești ScriptTag API, poți adăuga manual în `theme.liquid`:

```liquid
<script src="https://your-host.com/widget/search-widget.js"></script>
```

## 🚨 Troubleshooting

### Eroare la autentificare
- Verifică dacă HOST din `.env` corespunde cu URL-ul ngrok
- Asigură-te că ai configurat corect redirect URLs în Shopify Partners

### Produsele nu apar în căutare
- Rulează "Index Products Now" din dashboard
- Verifică permisiunile aplicației (read_products)

### Widget-ul nu se încarcă
- Verifică console-ul browserului pentru erori
- Asigură-te că ScriptTag a fost instalat corect
- Încearcă reinstall din dashboard

## 📝 License

MIT

## 👨‍💻 Dezvoltare

Pentru a contribui:

1. Fork the project
2. Creează branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide Pull Request

## 🤝 Support

Pentru suport tehnic, deschide un issue în repository sau contactează echipa de dezvoltare.
