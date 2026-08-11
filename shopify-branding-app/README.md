# Shopify Branding & Packaging App

## Descriere
Aplicație Shopify pentru branding și ambalaj personalizat. Permite admin-ului să încarce logo-ul, culorile brandului și mesajul de mulțumire, iar la fiecare comandă generează automat:
- Factură personalizată cu logo și mesaj
- Etichetă de livrare cu branding
- Card de mulțumire personalizat

## Funcționalități
- ✅ Autentificare Shopify OAuth 2.0
- ✅ Upload logo și configurare branding
- ✅ Generare PDF (facturi, etichete, carduri)
- ✅ Trimitere automată la furnizor (email/API)
- ✅ Dashboard admin cu comenzile și statusul branding-ului
- ✅ Previzualizare înainte de livrare

## Instalare

### 1. Clone și instalare dependențe
```bash
cd shopify-branding-app
npm install
```

### 2. Configurare variabile de mediu
Copiați `.env.example` în `.env` și completați valorile:
```bash
cp .env.example .env
```

### 3. Inițializare baza de date
Baza de date SQLite se va crea automat la prima rulare.

### 4. Pornire aplicație
```bash
# Development
npm run dev

# Production
npm start
```

## Structura Proiectului
```
shopify-branding-app/
├── backend/
│   ├── server.js           # Server principal Express
│   ├── routes/
│   │   ├── auth.js         # Autentificare Shopify
│   │   ├── admin.js        # Rute dashboard admin
│   │   ├── orders.js       # Gestionare comenzi
│   │   └── branding.js     # Configurare branding
│   ├── models/
│   │   └── database.js     # Model baza de date SQLite
│   ├── middleware/
│   │   └── auth.js         # Middleware autentificare
│   ├── views/
│   │   ├── layouts/
│   │   │   └── main.ejs    # Layout principal
│   │   ├── partials/
│   │   │   ├── header.ejs
│   │   │   └── footer.ejs
│   │   └── pages/
│   │       ├── dashboard.ejs
│   │       ├── branding.ejs
│   │       ├── orders.ejs
│   │       └── preview.ejs
│   └── utils/
│       ├── pdfGenerator.js # Generare PDF
│       └── emailService.js # Serviciu email
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── uploads/
│       ├── logos/
│       └── cards/
├── .env.example
├── package.json
└── README.md
```

## Variabile de Mediu (.env)
```
PORT=3000
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_SCOPES=read_orders,write_orders,read_products
SHOP_URL=your-shop.myshopify.com
APP_URL=http://localhost:3000
SESSION_SECRET=your_session_secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_email_password
SUPPLIER_EMAIL=supplier@example.com
SUPPLIER_API_URL=https://api.supplier.com/upload
```

## Utilizare

### 1. Instalare în Shopify
1. Accesați Shopify Admin
2. Mergeți la Apps → Develop apps
3. Creați o aplicație nouă
4. Configurați OAuth URL-urile către aplicația dvs.

### 2. Configurare Branding
1. Conectați-vă la dashboard
2. Încărcați logo-ul brandului
3. Setează culorile brandului
4. Adaugă mesajul de mulțumire

### 3. Gestionare Comenzi
1. Vizualizați toate comenzile în dashboard
2. Generați documente PDF pentru fiecare comandă
3. Previzualizați înainte de trimitere
4. Trimiteți automat la furnizor

## API Endpoints

### Auth
- `GET /auth` - Inițiere OAuth Shopify
- `GET /auth/callback` - Callback OAuth
- `POST /auth/logout` - Deconectare

### Branding
- `GET /admin/branding` - Vizualizare setări branding
- `POST /admin/branding` - Salvare setări branding
- `POST /admin/branding/logo` - Upload logo

### Orders
- `GET /admin/orders` - Listă comenzi
- `GET /admin/orders/:id` - Detalii comandă
- `POST /admin/orders/:id/generate` - Generare documente
- `GET /admin/orders/:id/preview` - Previzualizare PDF

## Tehnologii Utilizate
- **Backend:** Node.js + Express
- **Frontend:** EJS + CSS
- **Bază de date:** SQLite (better-sqlite3)
- **PDF Generation:** pdfkit
- **Email:** nodemailer
- **Shopify API:** @shopify/shopify-api

## License
MIT
