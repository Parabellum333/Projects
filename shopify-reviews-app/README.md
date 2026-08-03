# Shopify Reviews App - Video & UGC

O aplicație Shopify completă pentru gestionarea recenziilor cu video și conținut generat de utilizatori (UGC), similară cu Loox sau Judge.me.

## Funcționalități

- **Email automat** la 7 zile după livrare pentru solicitarea de recenzii
- **Recenzii multimedia**: rating (stele), text, poze și video
- **Dashboard admin** pentru aprobare/respingere recenzii
- **Widget personalizabil** pentru afișarea recenziilor pe pagina de produs
- **Sistem de recompense** opțional (puncte de loialitate)
- **Webhook orders/fulfilled** pentru declanșarea emailurilor

## Structura Proiectului

```
shopify-reviews-app/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependințe Node.js
├── .env.example          # Exemplu variabile de mediu
├── routes/
│   ├── auth.js           # Autentificare Shopify OAuth
│   ├── admin.js          # Rute dashboard admin
│   ├── api.js            # API endpoint-uri
│   └── webhook.js        # Webhook handlers
├── views/
│   ├── login.ejs         # Pagina de login
│   ├── thank-you.ejs     # Pagina de mulțumire
│   └── admin/
│       └── dashboard.ejs # Dashboard admin
├── public/
│   ├── css/
│   │   ├── style.css     # Stiluri dashboard
│   │   └── widget.css    # Stiluri widget recenzii
│   └── js/
│       ├── admin.js      # JavaScript dashboard
│       └── widget.js     # JavaScript widget
├── models/
│   └── database.js       # Configurare SQLite
├── middleware/
│   └── verify-shopify.js # Middleware verificare Shopify
├── utils/
│   ├── email.js          # Utilitare email (nodemailer)
│   └── cron.js           # Job-uri cron pentru emailuri
└── uploads/reviews/      # Stocare fișiere încărcate
```

## Instalare

### 1. Clonare și instalare dependințe

```bash
cd shopify-reviews-app
npm install
```

### 2. Configurare variabile de mediu

Creați un fișier `.env` în rădăcina proiectului:

```env
# Shopify App Credentials
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_SCOPES=read_orders,write_orders,read_products,write_script_tags,read_customers,write_customers

# App URL (pentru development folosește ngrok)
APP_URL=https://your-ngrok-url.ngrok.io

# Session Secret
SESSION_SECRET=your_random_secret_key_here

# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Database
DATABASE_PATH=./database.sqlite

# Port
PORT=3000
```

### 3. Obținere credențiale Shopify

1. Mergeți la [Shopify Partners](https://partners.shopify.com/)
2. Creați o nouă aplicație
3. Configurați URL-urile:
   - App URL: `https://your-ngrok-url.ngrok.io`
   - Allowed redirection URL(s): `https://your-ngrok-url.ngrok.io/auth/callback`
4. Copiați API Key și API Secret în `.env`

### 4. Pornire aplicație

```bash
# Development
npm run dev

# Production
npm start
```

Aplicația va rula pe `http://localhost:3000`

## Configurare Shopify

### 1. Instalare în magazin

1. Accesați: `https://your-ngrok-url.ngrok.io/auth?shop=your-store.myshopify.com`
2. Autorizați aplicația
3. Alegeți planul (dacă e cazul)

### 2. Configurare Webhook

După instalare, aplicația va configura automat webhook-ul `orders/fulfilled`.

### 3. Adăugare Widget în Temă

În Shopify Admin → Online Store → Themes → Edit Code:

În `theme.liquid`, înainte de `</body>`:

```liquid
<!-- Shopify Reviews Widget -->
<div id="shopify-reviews-widget" data-product-id="{{ product.id }}"></div>
<script src="https://your-ngrok-url.ngrok.io/widget.js"></script>
<script>
  ShopifyReviews.init({
    productId: {{ product.id }},
    shop: '{{ shop.domain }}',
    apiKey: 'your_public_key'
  });
</script>
```

## Utilizare Dashboard Admin

1. Accesați `/admin` din aplicație
2. Vizualizați toate recenziile
3. Aprobati sau respingeți recenziile
4. Configurați designul widget-ului (culori, poziție)

## API Endpoints

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/api/reviews` | Listează toate recenziile |
| POST | `/api/reviews` | Creează o recenzie nouă |
| PUT | `/api/reviews/:id/approve` | Aprobă o recenzie |
| DELETE | `/api/reviews/:id` | Șterge o recenzie |
| POST | `/webhook/orders/fulfilled` | Webhook comenzi finalizate |

## Sistem Email

Aplicația folosește Nodemailer pentru trimiterea emailurilor:

- **Trigger**: Webhook `orders/fulfilled`
- **Delay**: 7 zile de la livrare
- **Conținut**: Link unic pentru submitere recenzie

### Configurare SMTP Gmail

1. Activați 2FA în contul Google
2. Generați un "App Password"
3. Folosiți password-ul în `.env`

## Personalizare Widget

### Culori

În dashboard-ul admin, puteți configura:
- Culoare primară
- Culoare stele
- Culoare fundal
- Poziție widget (după descriere, înainte de add-to-cart, etc.)

### CSS Custom

Fișierul `public/css/widget.css` poate fi editat pentru stiluri avansate.

## Securitate

- Shopify OAuth 2.0 pentru autentificare
- Verificare HMAC pentru webhook-uri
- Session-based authentication pentru admin
- Validare fișiere încărcate (doar imagini și video)

## Troubleshooting

### Email-urile nu se trimit
- Verificați credențialele SMTP
- Asigurați-vă că portul 587 este deschis
- Pentru Gmail, folosiți "App Password", nu parola normală

### Widget-ul nu apare
- Verificați URL-ul scriptului în tema Shopify
- Asigurați-vă că există recenzii aprobate pentru produs
- Verificați consola browser-ului pentru erori

### Webhook nu funcționează
- Verificați logs în Shopify Admin → Settings → Notifications
- Asigurați-vă că APP_URL este accesibil din internet (folosiți ngrok)

## License

MIT
