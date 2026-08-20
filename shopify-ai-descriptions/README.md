# Shopify AI Product Descriptions

O aplicație Shopify care folosește Inteligența Artificială (OpenAI) pentru a genera descrieri de produse în 10 tonuri diferite.

## 🚀 Funcționalități

- **Generare AI cu OpenAI**: Creează 10 descrieri unice pentru fiecare produs
- **10 Tonuri Diferite**:
  - Profesionist
  - Prietenos
  - Persuasiv
  - Scurt (SEO)
  - Entuziast
  - Elegant
  - Tehnic
  - Emoțional
  - Urgent
  - Minimalist
- **Integrare Directă Shopify**: Salvează descrierile direct în produsele tale
- **Editare Descrieri**: Modifică descrierile generate înainte de salvare
- **Dashboard Admin**: Vizualizează istoricul generărilor
- **Autentificare OAuth 2.0**: Conectare securizată cu Shopify
- **Bază de Date SQLite**: Stocare locală a descrierilor generate

## 📋 Cerințe

- Node.js 16+ 
- Cont Shopify Partners (pentru a crea aplicația)
- API Key de la OpenAI
- Un magazin Shopify pentru testare

## 🛠️ Instalare

### 1. Clonează și instalează dependențele

```bash
cd shopify-ai-descriptions
npm install
```

### 2. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env`:

```bash
cp .env.example .env
```

Editează `.env` cu credențialele tale:

```env
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_merchant

OPENAI_API_KEY=your_openai_api_key

APP_URL=http://localhost:3000
PORT=3000

SESSION_SECRET=your_random_session_secret_here
DATABASE_PATH=./db/app.db
```

### 3. Obține credențialele Shopify

1. Mergi la [Shopify Partners](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Setează URL-urile:
   - App URL: `http://localhost:3000`
   - Allowed redirection URL(s): `http://localhost:3000/auth/callback`
4. Copiază API Key și API Secret în `.env`

### 4. Obține API Key OpenAI

1. Mergi la [OpenAI Platform](https://platform.openai.com/)
2. Creează un API key
3. Adaugă-l în `.env`

### 5. Pornește aplicația

```bash
npm start
```

Sau pentru development cu auto-reload:

```bash
npm run dev
```

Accesează `http://localhost:3000` în browser.

## 📖 Utilizare

### 1. Autentificare

- Introdu domeniul magazinului tău Shopify (ex: `my-store.myshopify.com`)
- Autorizează aplicația să acceseze produsele

### 2. Generare Descrieri

1. Mergi la pagina **Generator**
2. Completează:
   - Numele produsului
   - Caracteristicile principale
   - Publicul țintă (opțional)
3. Apasă **Generează 10 Descrieri**
4. Așteaptă câteva secunde pentru generarea AI

### 3. Editare și Salvare

- **Copiază**: Copiază descrierea în clipboard
- **Editează**: Modifică descrierea direct în interfață
- **Salvează în Shopify**: Salvează descrierea în produsul din Shopify
  - Va trebui să introduci ID-ul produsului Shopify

### 4. Istoric

- Vizualizează toate descrierile generate
- Caută după numele produsului sau ton
- Copiază sau vizualizează descrierile anterioare

## 🗂️ Structura Fișiere

```
shopify-ai-descriptions/
├── app.js                 # Main application
├── package.json           # Dependencies
├── .env.example          # Environment variables template
├── db/
│   └── database.js       # SQLite database setup
├── middleware/
│   ├── shopify.js        # Shopify API configuration
│   └── auth.js           # Authentication middleware
├── routes/
│   ├── auth.js           # OAuth routes
│   ├── api.js            # API endpoints
│   └── dashboard.js      # Dashboard routes
├── views/
│   ├── auth.ejs          # Login page
│   ├── dashboard.ejs     # Main dashboard
│   ├── generator.ejs     # Description generator
│   ├── history.ejs       # Generation history
│   ├── error.ejs         # Error page
│   └── partials/
│       └── header.ejs    # Navigation header
└── public/
    └── css/
        └── style.css     # Styles
```

## 🗄️ Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

### shops
- `id` - Primary key
- `shop_domain` - Domeniul magazinului Shopify
- `access_token` - Token de acces OAuth
- `scope` - Permisiuni acordate

### products
- `id` - Primary key
- `shop_id` - Foreign key către shops
- `shopify_product_id` - ID-ul produsului în Shopify
- `product_name` - Numele produsului

### descriptions
- `id` - Primary key
- `product_id` - Foreign key către products
- `tone` - Tonul descrierii
- `description` - Textul descrierii

## 🔐 Permisiuni Shopify

Aplicația cere următoarele permisiuni:
- `read_products` - Citire produse
- `write_products` - Scriere/actualizare produse
- `read_merchant` - Citire informații magazin

## ⚙️ API Endpoints

### POST /api/generate
Generează descrieri pentru un produs.

**Body:**
```json
{
  "productName": "Ceas Smart Watch Pro",
  "features": "- Ecran AMOLED\n- Rezistență apă",
  "targetAudience": "Tineri activi"
}
```

**Response:**
```json
{
  "success": true,
  "descriptions": [...],
  "productId": 1
}
```

### POST /api/save-to-shopify
Salvează o descriere în Shopify.

**Body:**
```json
{
  "productId": 1,
  "description": "Textul descrierii...",
  "shopifyProductId": "123456789"
}
```

### GET /api/shopify-products
Obține lista de produse din Shopify.

## 🎨 Personalizare CSS

Poți modifica culorile și stilul în `/public/css/style.css`. Tema actuală folosește un gradient violet-albastru.

## 🐛 Depanare

### Eroare de autentificare Shopify
- Verifică dacă APP_URL este setat corect în `.env`
- Asigură-te că URL-ul de redirect este configurat în Shopify Partners

### Eroare OpenAI API
- Verifică dacă OPENAI_API_KEY este valid
- Asigură-te că ai credit în contul OpenAI

### Eroare bază de date
- Șterge fișierul `db/app.db` și repornește aplicația
- Verifică permisiunile pe folderul `db/`

## 📝 License

MIT License

## 👨‍💻 Developer

Aplicație creată pentru generarea automată de descrieri de produse folosind AI.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rugăm să:

1. Fork the project
2. Creează un branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

---

**Notă**: Această aplicație este destinată utilizării în medii de dezvoltare și producție mică. Pentru scalare, recomandăm migrarea la o bază de date PostgreSQL sau MySQL.
