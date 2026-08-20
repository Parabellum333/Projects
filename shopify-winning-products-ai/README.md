# 🚀 Winning Products AI - Shopify App

O aplicație Shopify completă pentru găsirea produselor câștigătoare cu ajutorul inteligenței artificiale.

![Dashboard Preview](./public/images/dashboard-preview.png)

## ✨ Funcționalități Principale

### 🔍 Cercetare Produse Multi-Sursă
- **Shopify App Store** - Scanează cele mai vândute produse
- **TikTok Trends** - Identifică produse virale
- **Instagram Reels** - Analizează produse trending
- **Amazon Bestsellers** - Monitorizează top vânzări

### 🤖 Analiză AI Avansată
Fiecare produs este analizat de OpenAI API și primește:
- **Scor de Cerere (0-100)** - Popularitate și trend
- **Scor de Competiție (0-100)** - Nivel de saturație a pieței
- **Profit Potențial (0-100)** - Estimare marjă profit
- **Scor Trending (0-100)** - Potențial viral social media

### 📊 Dashboard Admin Complet
- Statistici în timp real
- Top produse zilnice actualizate automat
- Distribuție pe platforme și categorii
- Alerte trending în timp real

### 💾 Watchlist Personalizat
- Salvează produsele favorite
- Organizare pe magazin Shopify
- Acces rapid la link-uri furnizori

### 📧 Notificări Automate
- Email când un produs devine trending
- Daily digest cu top produse
- Alertă pentru produse cu scor viral ridicat

### 🔗 Link-uri Furnizori
Pentru fiecare produs găsești:
- AliExpress
- Alibaba
- Temu

## 🛠️ Tehnologii Utilizate

| Component | Tehnologie |
|-----------|-----------|
| Backend | Node.js + Express |
| Frontend | EJS + CSS Modern |
| Baza de Date | SQLite (better-sqlite3) |
| AI Analysis | OpenAI API (GPT-4) |
| Shopify Integration | Shopify API (OAuth 2.0) |
| Web Scraping | Cheerio + Puppeteer |
| Email | Nodemailer |
| Scheduled Tasks | node-cron |

## 📁 Structura Proiectului

```
shopify-winning-products-ai/
├── app.js                 # Main application entry point
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── config/
│   ├── database.js       # SQLite database configuration
│   └── shopify.js        # Shopify API configuration
├── routes/
│   ├── auth.js           # Shopify OAuth routes
│   ├── products.js       # Product analysis routes
│   ├── watchlist.js      # Watchlist management routes
│   └── dashboard.js      # Dashboard data routes
├── services/
│   ├── aiAnalyzer.js     # OpenAI integration service
│   ├── productScraper.js # Web scraping service
│   └── emailService.js   # Email notifications service
├── views/
│   ├── layouts/
│   │   └── main.ejs      # Main layout template
│   ├── partials/
│   │   ├── header.ejs    # Header component
│   │   └── footer.ejs    # Footer component
│   ├── dashboard.ejs     # Dashboard page
│   ├── products.ejs      # Products listing page
│   ├── watchlist.ejs     # Watchlist page
│   └── trending.ejs      # Trending products page
├── public/
│   ├── css/
│   │   └── style.css     # Main stylesheet
│   └── js/
│       └── app.js        # Frontend JavaScript
└── data/
    └── products.db       # SQLite database (auto-created)
```

## 🚀 Instalare

### 1. Clone & Install Dependencies

```bash
cd shopify-winning-products-ai
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Editează `.env` cu credențialele tale:

```env
# Shopify App Credentials
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders
SHOPIFY_HOST_NAME=localhost:3000

# OpenAI API
OPENAI_API_KEY=sk-your-openai-api-key

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=noreply@yourapp.com

# Database
DATABASE_PATH=./data/products.db

# App URL
APP_URL=http://localhost:3000

# Session Secret
SESSION_SECRET=your-random-secret-key-here
```

### 3. Create Shopify App

1. Mergi la [Shopify Partners Dashboard](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Obține API Key și API Secret
4. Setează redirect URL: `http://localhost:3000/auth/shopify/callback`

### 4. Start Application

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Aplicația va fi disponibilă la: `http://localhost:3000`

## 📖 Utilizare

### Instalare în Magazin Shopify

1. Deschide aplicația: `http://localhost:3000`
2. Click pe "Instalează Aplicația"
3. Introdu domain-ul magazinului tău Shopify (ex: `mystore.myshopify.com`)
4. Autorizează permisiunile
5. Vei fi redirecționat către dashboard

### Analiză Produse

1. Din dashboard, click pe **"Analizează Produse"**
2. Așteaptă finalizarea analizei AI
3. Explorează rezultatele cu scoruri și recomandări

### Gestionare Watchlist

1. Navighează la secțiunea **Produse**
2. Click **"Adaugă în Watchlist"** pe produsele dorite
3. Accesează **Watchlist** pentru a vedea produsele salvate

### Primire Notificări

- Notificări automate când produsele devin trending
- Daily digest la ora 8:00 AM
- Configurate prin cron jobs în `app.js`

## 🔌 API Endpoints

### Authentication
- `GET /auth/shopify/install?shop={shop_domain}` - Inițiază OAuth flow
- `GET /auth/shopify/callback` - OAuth callback handler
- `GET /auth/status/:shop` - Verifică status instalare

### Products
- `GET /api/products` - Listează toate produsele
- `GET /api/products/:id` - Detalii produs
- `POST /api/products/analyze` - Analizează produse noi
- `POST /api/products/refresh` - Reîmprospătează date

### Watchlist
- `GET /api/watchlist?shop={shop_domain}` - Obține watchlist
- `POST /api/watchlist/add` - Adaugă produs în watchlist
- `DELETE /api/watchlist/remove/:product_id` - Elimină din watchlist
- `GET /api/watchlist/check/:product_id` - Verifică status

### Dashboard
- `GET /api/dashboard/stats` - Statistici generale
- `GET /api/dashboard/daily-top` - Top produse zilnice
- `POST /api/dashboard/daily-top/update` - Actualizează top zilnic

## ⚙️ Cron Jobs

Aplicația include job-uri automate:

```javascript
// Zilnic la 8:00 AM - Actualizează top produse
'0 8 * * *'

// La fiecare 6 ore - Verifică produse trending noi
'0 */6 * * *'
```

## 🔐 Securitate

- OAuth 2.0 pentru autentificare Shopify
- Session-based authentication
- XSS protection în frontend
- SQL injection prevention (prepared statements)
- Environment variables pentru date sensibile

## 📝 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rog să:

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Support

Pentru suport tehnic sau întrebări:
- Email: support@winningproducts.ai
- Documentation: [Link către docs]

## 🎯 Roadmap

- [ ] Integrare Google Trends API
- [ ] Machine Learning model propriu pentru predicții
- [ ] Chrome Extension pentru research rapid
- [ ] API public pentru dezvoltatori
- [ ] Multi-language support
- [ ] Mobile app (React Native)

---

**Creat cu ❤️ pentru antreprenorii de dropshipping**

*Winning Products AI © 2024 - Toate drepturile rezervate*
