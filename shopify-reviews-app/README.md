# Shopify Reviews App - Video & UGC

O aplicație Shopify completă pentru gestionarea recenziilor cu video și conținut generat de utilizatori (UGC), similară cu Loox sau Judge.me.

## 🌟 Funcționalități

- **📧 Email automat** la 7 zile după livrare pentru solicitarea de recenzii
- **📸 Recenzii multimedia**: rating (stele), text, poze și video
- **🎛️ Dashboard admin** pentru aprobare/respingere recenzii
- **🎨 Widget personalizabil** pentru afișarea recenziilor pe pagina de produs
- **🎁 Sistem de recompense** opțional (puncte de loialitate)
- **🔗 Webhook orders/fulfilled** pentru declanșarea emailurilor
- **☁️ Cloudinary integration** pentru stocare imagini/video în cloud
- **🔐 Shopify OAuth 2.0** pentru autentificare securizată

## 📁 Structura Proiectului

```
shopify-reviews-app/
├── app.js                      # Aplicația principală Express
├── package.json                # Dependințe Node.js
├── .env.example               # Exemplu variabile de mediu
├── README.md                   # Documentație
├── routes/
│   ├── auth.js                # Autentificare Shopify OAuth
│   ├── admin.js               # Rute dashboard admin
│   ├── api.js                 # API endpoint-uri pentru recenzii
│   ├── review.js              # Pagina de submitere recenzie
│   └── webhook.js             # Webhook handlers (orders/fulfilled)
├── views/
│   ├── login.ejs              # Pagina de login
│   ├── review-submit.ejs      # Pagina submitere recenzie
│   ├── 404.ejs                # Pagina 404
│   └── admin/
│       ├── dashboard.ejs      # Dashboard principal
│       ├── reviews.ejs        # Lista toate recenziile
│       ├── products.ejs       # Lista produse
│       └── settings.ejs       # Setări widget
├── public/
│   ├── css/
│   │   ├── style.css          # Stiluri dashboard admin
│   │   └── widget.css         # Stiluri widget recenzii
│   └── js/
│       └── widget.js          # JavaScript widget pentru tema Shopify
├── models/
│   └── database.js            # Configurare SQLite și tabele
├── middleware/
│   └── verify-shopify.js      # Middleware verificare Shopify HMAC
├── utils/
│   ├── email.js               # Utilitare email (nodemailer)
│   └── cron.js                # Job-uri cron pentru emailuri programate
└── uploads/reviews/           # Stocare locală fișiere încărcate
```

## 🚀 Instalare

### 1. Cerințe Prealabile

- Node.js 16+ instalat
- Cont Shopify Partners
- Cont SMTP (Gmail sau alt provider)
- ngrok pentru development (opțional pentru production)

### 2. Clonare și Instalare Dependințe

```bash
cd shopify-reviews-app
npm install
```

### 3. Configurare Variabile de Mediu

Creați un fișier `.env` în rădăcina proiectului copiind din `.env.example`:

```bash
cp .env.example .env
```

Editați `.env` cu valorile dumneavoastră:

```env
# Shopify App Credentials
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_orders,write_orders,read_products,write_script_tags,read_customers,write_customers,write_themes

# App URL (pentru development folosește ngrok)
APP_URL=https://your-ngrok-url.ngrok.io

# Session Secret (generează un string aleatoriu lung)
SESSION_SECRET=your_random_secret_key_minimum_32_characters_long

# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password_here

# Database
DATABASE_PATH=./database.sqlite

# Port
PORT=3000

# Environment
NODE_ENV=development
```

### 4. Obținere Credențiale Shopify

1. Mergeți la [Shopify Partners Dashboard](https://partners.shopify.com/)
2. Creați un nou magazin de development (sau folosiți unul existent)
3. În Apps → Create app
4. Configurați aplicația:
   - **App name**: Reviews App
   - **App URL**: `https://your-ngrok-url.ngrok.io`
   - **Allowed redirection URL(s)**: `https://your-ngrok-url.ngrok.io/auth/callback`
5. În Configuration → API access requests, selectați scope-urile:
   - `read_orders`, `write_orders`
   - `read_products`, `write_products`
   - `write_script_tags`
   - `read_customers`, `write_customers`
   - `write_themes`
6. Salvați și copiați **API Key** și **API Secret** în `.env`

### 5. Configurare ngrok (Development)

```bash
# Instalează ngrok dacă nu îl ai
npm install -g ngrok

# Pornește aplicația într-un terminal
npm start

# În alt terminal, expune portul 3000
ngrok http 3000
```

Copiază URL-ul generat de ngrok (ex: `https://abc123.ngrok.io`) în `.env` la `APP_URL`.

### 6. Configurare SMTP Gmail

1. Activează 2-Factor Authentication în contul Google
2. Generează un "App Password":
   - Mergi la [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
   - Selectează "Mail" și dispozitivul
   - Copiază password-ul generat
3. Adaugă password-ul în `.env` la `SMTP_PASS`

### 7. Pornire Aplicație

```bash
# Development (cu auto-reload)
npm run dev

# Production
npm start
```

Aplicația va rula pe `http://localhost:3000`

## 🔧 Configurare Shopify

### 1. Instalare în Magazin

1. Accesați: `https://your-ngrok-url.ngrok.io/auth?shop=your-store.myshopify.com`
2. Click "Connect with Shopify"
3. Autorizați aplicația în fereastra Shopify
4. Veți fi redirecționat către dashboard

### 2. Verificare Webhook

După instalare, aplicația configurează automat webhook-ul `orders/fulfilled`.

Pentru verificare manuală:
- Shopify Admin → Settings → Notifications → Webhooks
- Ar trebui să vedeți webhook-ul către `https://your-ngrok-url.ngrok.io/webhook/orders/fulfilled`

### 3. Adăugare Widget în Temă

#### Metoda 1: Editare Manuală a Temei

1. Shopify Admin → Online Store → Themes
2. Click "..." → Edit code
3. Deschideți `sections/main-product.liquid` sau `templates/product.liquid`
4. Adăugați codul la finalul fișierului:

```liquid
<!-- Shopify Reviews Widget -->
<div id="shopify-reviews-widget"></div>

<script>
  window.SHOPIFY_REVIEWS_API_URL = 'https://your-ngrok-url.ngrok.io';
  window.SHOPIFY_REVIEWS_SHOP_DOMAIN = '{{ shop.domain }}';
  window.SHOPIFY_REVIEWS_PRODUCT_ID = {{ product.id }};
</script>
<script src="https://your-ngrok-url.ngrok.io/js/widget.js"></script>
<link rel="stylesheet" href="https://your-ngrok-url.ngrok.io/css/widget.css">
```

5. Save

#### Metoda 2: Folosind App Embed Blocks (Recomandat)

1. În theme editor, mergeți la Product Pages
2. Add block → Custom Liquid
3. Lipiți codul de mai sus
4. Save

## 🎛️ Utilizare Dashboard Admin

### Dashboard Principal (`/admin/dashboard`)

- Vizualizați statistici generale:
  - Total recenzii
  - Recenzii pending
  - Recenzii aprobate
  - Recenzii respinse
- Listează ultimele 10 recenzii
- Setări rapide widget

### Management Recenzii (`/admin/reviews`)

- Filtrare după status (Toate, Pending, Aprobate, Respinse)
- Aprobare/Respingere recenzii individuale
- Ștergere recenzii
- Vizualizare media atașată

### Produse (`/admin/products`)

- Listă produse cu recenzii
- Rating mediu per produs
- Număr recenzii per produs

### Setări (`/admin/settings`)

- **Design Widget**:
  - Culoare primară
  - Culoare stele
  - Culoare fundal
  - Poziție pe pagină
- **Opțiuni Afișare**:
  - Arată poze în recenzii
  - Arată video în recenzii
  - Necesită aprobare înainte de publicare
- **Puncte Loialitate**:
  - Activează sistem de puncte
  - Puncte per recenzie
  - Puncte per poză
  - Puncte per video

## 📡 API Endpoints

| Method | Endpoint | Descriere | Auth |
|--------|----------|-----------|------|
| GET | `/api/reviews` | Listează recenzii pentru un produs | Public |
| POST | `/api/reviews` | Creează o recenzie nouă | Public |
| GET | `/api/reviews/:id` | Detalii recenzie | Public |
| PUT | `/api/reviews/:id/approve` | Aprobă o recenzie | Admin |
| DELETE | `/api/reviews/:id` | Șterge o recenzie | Admin |
| POST | `/webhook/orders/fulfilled` | Webhook comenzi finalizate | Shopify HMAC |
| POST | `/webhook/products/update` | Webhook actualizare produs | Shopify HMAC |

### Exemplu Request API

```javascript
// Obține recenzii pentru un produs
fetch('https://your-app.com/api/reviews?shop=store.myshopify.com&product_id=12345')
  .then(res => res.json())
  .then(data => console.log(data));

// Submit recenzie nouă
const formData = new FormData();
formData.append('shop', 'store.myshopify.com');
formData.append('product_id', '12345');
formData.append('customer_email', 'client@email.com');
formData.append('rating', '5');
formData.append('title', 'Produs excelent!');
formData.append('body', 'Sunt foarte mulțumit de achiziție.');
formData.append('media', fileInput.files[0]);

fetch('https://your-app.com/api/reviews', {
  method: 'POST',
  body: formData
});
```

## 📧 Sistem Email

### Configurare

Aplicația folosește Nodemailer pentru trimiterea emailurilor.

- **Trigger**: Webhook `orders/fulfilled` de la Shopify
- **Delay**: 7 zile de la livrare (configurabil)
- **Conținut**: Email HTML cu link unic pentru submitere recenzie

### Template Email

Email-ul include:
- Salut personalizat
- Imagine produs
- Buton CTA "Lasă o recenzie"
- Informații despre puncte loialitate

### Alte Provider-e SMTP

```env
# SendGrid
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key

# Mailgun
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@your-domain.mailgun.org
SMTP_PASS=your_mailgun_password

# Outlook/Hotmail
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your_email@outlook.com
SMTP_PASS=your_password
```

## ☁️ Cloudinary Integration (Opțional)

Pentru stocare cloud a fișierelor media:

1. Creează cont pe [Cloudinary](https://cloudinary.com/)
2. Obține credențialele din Dashboard
3. Adaugă în `.env`:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

4. Implementează upload în `routes/api.js` (codul actual stochează local)

## 🎁 Sistem Loialitate

Aplicația include un sistem simplu de puncte:

- Puncte per recenzie: 10 (default)
- Puncte per poză: 5 (default)
- Puncte per video: 15 (default)

### Integrare cu Aplicații Externe

Pentru integrare cu Smile.io, LoyaltyLion, etc.:

1. Activează `LOYALTY_INTEGRATION_ENABLED=true` în `.env`
2. Implementează call-uri API către platforma de loialitate în `routes/api.js`

## 🔐 Securitate

- **OAuth 2.0**: Autentificare prin Shopify
- **HMAC Verification**: Toate webhook-urile sunt verificate
- **Session-based Auth**: Sesiuni securizate pentru admin
- **File Validation**: Doar imagini și video acceptate
- **SQL Injection Protection**: Prepared statements în SQLite

## 🐛 Troubleshooting

### Email-urile nu se trimit

1. Verifică credențialele SMTP în `.env`
2. Asigură-te că portul 587 este deschis în firewall
3. Pentru Gmail, folosește "App Password", nu parola normală
4. Verifică logs: `console.log` în `utils/email.js`

### Widget-ul nu apare în pagina produsului

1. Verifică URL-ul scriptului în tema Shopify
2. Asigură-te că există recenzii aprobate pentru produs
3. Verifică consola browser-ului pentru erori (F12)
4. Testează API-ul: `https://your-app.com/api/reviews?shop=...&product_id=...`

### Webhook nu funcționează

1. Verifică logs în Shopify Admin → Settings → Notifications
2. Asigură-te că APP_URL este accesibil din internet (folosește ngrok)
3. Verifică dacă shop-ul este instalat în baza de date
4. Testează manual webhook-ul cu un tool gen Postman

### Eroare OAuth

1. Verifică dacă APP_URL corespunde cu cel din Shopify Partners
2. Verifică redirect URL: `https://your-app.com/auth/callback`
3. Asigură-te că API Key și Secret sunt corecte
4. Șterge sesiunea și încearcă din nou

### Fișierele nu se încarcă

1. Verifică permisiunile folderului `uploads/reviews/`
2. Verifică limita de dimensiune (default 50MB)
3. Asigură-te că tipul fișierului este permis

## 📊 Baza de Date

### Tabele Principale

- **shops**: Magazine care au instalat aplicația
- **products**: Produse sincronizate din Shopify
- **reviews**: Recenzii cu rating și text
- **review_media**: Poze și video atașate recenziilor
- **review_requests**: Emailuri programate
- **shop_settings**: Configurări per shop
- **loyalty_points**: Log puncte loialitate

### Backup Database

```bash
# Copiază fișierul SQLite
cp database.sqlite database_backup_$(date +%Y%m%d).sqlite
```

## 🚀 Deployment Production

### Opțiuni Hosting

1. **Heroku**: 
   ```bash
   heroku create your-app-name
   git push heroku main
   heroku config:set SHOPIFY_API_KEY=...
   ```

2. **Railway**: Conectează repository GitHub

3. **DigitalOcean App Platform**: Deploy direct din Git

4. **VPS**: PM2 + Nginx + SSL

### Variabile de Mediu Production

```env
NODE_ENV=production
APP_URL=https://your-domain.com
SESSION_SECRET=<strong-random-string>
DATABASE_PATH=/var/data/reviews.db
```

### SSL Certificate

Folosește Let's Encrypt pentru SSL gratuit:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## 📝 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Suport

Pentru întrebări sau probleme:
- Deschide un issue pe GitHub
- Contactează developer-ul

## 🔄 Changelog

### v1.0.0
- Launch inițial
- OAuth Shopify
- Email automation
- Widget personalizabil
- Dashboard admin
- Sistem loialitate
