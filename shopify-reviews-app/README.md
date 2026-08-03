# Shopify Reviews App - Video & UGC Support

O aplicație completă de recenzii pentru Shopify, similară cu Loox sau Judge.me, care permite clienților să lase recenzii cu rating, text, poze și video.

## 🌟 Funcționalități

### Pentru Clienți:
- **Email automat** la 7 zile după livrare cu link pentru recenzie
- **Recenzii multimedia**: rating (stele), text, poze și video
- **Formular simplu** de submitere a recenziilor
- **Sistem de recompense**: puncte de loialitate pentru recenzii (opțional)

### Pentru Admin:
- **Dashboard complet** cu statistici și recenzii recente
- **Moderare recenzii**: aprobare/respingere/recenzii
- **Configurare widget**: culori, poziție, opțiuni de afișare
- **Setări email**: subiect, delay de trimitere
- **Gestiune puncte loialitate**

## 📁 Structura Proiectului

```
shopify-reviews-app/
├── app.js                      # Main application entry point
├── package.json                # Dependencies
├── .env.example                # Environment variables template
├── config/
│   ├── shopify.js              # Shopify API configuration
│   └── email.js                # Email (nodemailer) configuration
├── middleware/
│   ├── auth.js                 # Authentication middleware
│   └── upload.js               # File upload handling (multer)
├── models/
│   ├── database.js             # SQLite database initialization
│   ├── Shop.js                 # Shop model
│   ├── Review.js               # Review model
│   ├── AppSettings.js          # App settings model
│   └── EmailQueue.js           # Email queue model
├── routes/
│   ├── auth.js                 # OAuth authentication routes
│   ├── admin.js                # Admin dashboard routes
│   ├── api.js                  # Public API routes
│   ├── widget.js               # Widget script & styles
│   └── webhooks.js             # Shopify webhooks handler
├── services/
│   └── emailSender.js          # Email queue processor
├── views/
│   ├── login.ejs               # Login/install page
│   ├── error.ejs               # Error page
│   ├── review-form.ejs         # Standalone review form
│   └── admin/
│       ├── dashboard.ejs       # Admin dashboard
│       ├── reviews.ejs         # Reviews management
│       ├── settings.ejs        # Settings page
│       └── install-script.ejs  # Widget installation guide
├── public/
│   ├── uploads/
│   │   ├── photos/             # Uploaded photos
│   │   └── videos/             # Uploaded videos
│   ├── css/                    # Static CSS files
│   └── js/                     # Static JS files
└── data/
    └── reviews.db              # SQLite database (auto-created)
```

## 🚀 Instalare

### 1. Clonare și instalare dependințe

```bash
cd shopify-reviews-app
npm install
```

### 2. Configurare variabile de mediu

Copiați `.env.example` în `.env` și completați valorile:

```bash
cp .env.example .env
```

Editați `.env` cu următoarele valori:

```env
# Shopify Configuration (obținute din Shopify Partner Dashboard)
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_script_tags,read_customers

# App Configuration
APP_URL=https://your-app-url.com  # URL-ul public al aplicației (ex: ngrok sau server production)
PORT=3000

# Database
DATABASE_PATH=./data/reviews.db

# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password  # App password, nu parola normală!
EMAIL_FROM=reviews@yourapp.com

# File Upload
MAX_FILE_SIZE=52428800  # 50MB pentru video
```

### 3. Configurare Shopify App

1. Mergeți la [Shopify Partner Dashboard](https://partners.shopify.com/)
2. Creați o aplicație nouă
3. Configurați OAuth redirect URLs:
   - `https://your-app-url.com/auth/callback`
4. Setați scope-urile necesare:
   - `read_products, write_products, read_orders, write_script_tags, read_customers`
5. Copiați API Key și API Secret în `.env`

### 4. Pornire aplicație

```bash
# Development mode (cu auto-reload)
npm run dev

# Production mode
npm start
```

Aplicația va rula pe `http://localhost:3000` (sau portul specificat).

### 5. Expunere către internet (pentru development)

Pentru testing local, folosiți ngrok:

```bash
ngrok http 3000
```

Actualizați `APP_URL` în `.env` cu URL-ul ngrok (ex: `https://abc123.ngrok.io`).

## 📧 Configurare Email

### Gmail (recomandat pentru testing)

1. Activați 2-Factor Authentication în contul Google
2. Generați un "App Password":
   - Mergeți la [Google Account Security](https://myaccount.google.com/security)
   - Selectați "App passwords"
   - Generați o parolă pentru "Mail"
3. Folosiți această parolă în `SMTP_PASS`

### Alte servicii SMTP

- **SendGrid**: `smtp.sendgrid.net`, port 587
- **Mailgun**: `smtp.mailgun.org`, port 587
- **Outlook**: `smtp.office365.com`, port 587

## 🔧 Utilizare

### Instalare într-un store Shopify

1. Accesați `https://your-app-url.com/auth?shop=your-store.myshopify.com`
2. Autorizați aplicația în Shopify
3. Veți fi redirecționat către dashboard

### Instalare Widget în Temă

1. În dashboard, mergeți la "Install Widget"
2. Copiați codul generat
3. În Shopify Admin: Online Store → Themes → Edit code
4. Deschideți `theme.liquid`
5. Lipiți codul înainte de `</body>`

Codul de instalat:

```html
<!-- Shopify Reviews App Widget -->
<div id="reviews-widget-container"></div>
<script src="https://your-app-url.com/widget/script.js?shop=your-store"></script>
<link rel="stylesheet" href="https://your-app-url.com/widget/styles.css?shop=your-store">
<!-- End Reviews Widget -->
```

### Înregistrare Webhooks

După instalare, mergeți la "Install Widget" și apăsați "Register Webhooks" pentru a:
- Trimite emailuri automate după livrarea comenzilor
- Gestiona dezinstalarea aplicației

## 🎨 Personalizare Widget

### Din Dashboard

Accesați Settings pentru a configura:
- **Culori**: primary și secondary
- **Poziție**: below_description, below_images, tab
- **Opțiuni**: show_photos, show_videos, require_approval
- **Puncte loialitate**: valori personalizabile
- **Email**: subject și delay

### Programatic

Widget-ul preia automat setările din baza de date și le aplică în CSS-ul generat dinamic.

## 📊 Bază de Date

Aplicația folosește SQLite cu următoarele tabele:

- **shops**: Store-uri instalate
- **products**: Produse asociate
- **reviews**: Recenzii (cu poze/video)
- **email_queue**: Coadă de emailuri programate
- **app_settings**: Setări per store

## 🔌 API Endpoints

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/widget/api/:productId` | Get approved reviews for product |
| POST | `/api/reviews` | Submit new review |
| GET | `/widget/styles.css` | Widget CSS (dynamic) |
| GET | `/widget/script.js` | Widget JavaScript |

### Admin (necesită auth)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin` | Dashboard |
| GET | `/admin/reviews` | Toate recenziile |
| POST | `/admin/reviews/:id/approve` | Aprobă recenzie |
| POST | `/admin/reviews/:id/reject` | Respinge recenzie |
| DELETE | `/admin/reviews/:id` | Șterge recenzie |
| GET | `/admin/settings` | Setări |
| POST | `/admin/settings` | Salvează setări |

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/webhooks/orders/fulfilled` | Comandă livrată (programează email) |
| POST | `/webhooks/app/uninstalled` | Aplicație dezinstalată |
| GET | `/webhooks/register` | Înregistrează webhooks |

## ⚙️ Email Queue Processor

Serviciul `emailSender.js` rulează automat și procesează coada de emailuri:

- Verifică emailurile pending la fiecare oră
- Trimite emailuri către clienți
- Marchează emailurile ca sent/failed

Pentru production, rulați ca process separat:

```bash
node services/emailSender.js
```

Sau integrați cu un cron job:

```bash
# Crontab example (la fiecare oră)
0 * * * * cd /path/to/app && node services/emailSender.js
```

## 🔐 Securitate

- OAuth 2.0 pentru autentificare Shopify
- Verificare access token la fiecare request
- File type validation pentru upload-uri
- File size limits configurabile
- SQL injection prevention (parameterized queries)

## 🧪 Testing

### Testare locală

1. Porniți aplicația: `npm run dev`
2. Deschideți `http://localhost:3000`
3. Introduceți domain-ul store-ului de test
4. Parcurgeți flow-ul de OAuth

### Testare webhook-uri

Folosiți [ngrok](https://ngrok.com/) pentru a expune localhost:

```bash
ngrok http 3000
```

Apoi testați webhook-urile din Shopify Admin sau folosiți un tool gen [RequestBin](https://requestbin.com/).

## 🚨 Troubleshooting

### Eroare OAuth

- Verificați APP_URL să fie corect
- Asigurați-vă că redirect URLs sunt configurate în Shopify
- Verificați scope-urile

### Email-uri nu se trimit

- Verificați credențialele SMTP
- Pentru Gmail, folosiți App Password, nu parola normală
- Verificați firewall-ul pentru portul 587

### Widget nu apare

- Verificați că script-ul este inclus în theme.liquid
- Deschideți console-ul browser-ului pentru erori
- Asigurați-vă că APP_URL este accesibil din internet

### Upload fișiere eșuează

- Verificați permisiunile folderului `public/uploads/`
- Verificați MAX_FILE_SIZE în `.env`
- Asigurați-vă că tipurile de fișiere sunt permise

## 📝 License

MIT License - free to use for commercial projects.

## 🤝 Support

Pentru suport sau feature requests, creați un issue în repository.

---

**Dezvoltat cu ❤️ pentru comunitatea Shopify**
