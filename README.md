# Shopify Cart Recovery App

Aplicație Shopify pentru recuperarea automată a coșurilor abandonate, similară cu Omnisend/Klaviyo.

## 🚀 Funcționalități

- **Monitorizare Coșuri Abandonate**: Webhook "cart/update" pentru tracking în timp real
- **Email Automate**: Serie de 3 emailuri programate (1h, 24h, 72h)
- **SMS Recuperare**: Mesaje SMS opționale prin Twilio
- **Personalizare Avansată**: Nume client, produse din coș, link direct de recuperare
- **Dashboard Admin**: Interfață completă pentru gestionare și statistici
- **Template-uri Editabile**: Configurează conținutul emailurilor și SMS-urilor

## 📁 Structura Proiectului

```
shopify-cart-recovery/
├── app.js                 # Aplicația principală Express
├── config/
│   └── database.js        # Configurare SQLite
├── models/
│   ├── Shop.js            # Model magazin
│   ├── Cart.js            # Model coș
│   ├── EmailTemplate.js   # Template-uri email
│   └── SMSTemplate.js     # Template-uri SMS
├── routes/
│   ├── index.js           # Rute principale
│   ├── auth.js            # Autentificare OAuth
│   ├── admin.js           # Dashboard admin
│   └── webhooks.js        # Webhook-uri Shopify
├── services/
│   ├── EmailService.js    # Serviciu email (Nodemailer)
│   ├── SMSService.js      # Serviciu SMS (Twilio)
│   ├── ShopifyService.js  # Integrare Shopify API
│   └── CronService.js     # Job-uri programate (node-cron)
├── views/
│   ├── layouts/           # Layout-uri EJS
│   ├── partials/          # Componente reutilizabile
│   └── pages/             # Pagini aplicație
├── public/
│   ├── css/style.css      # Stiluri CSS
│   └── js/main.js         # JavaScript frontend
├── .env.example           # Exemplu variabile de mediu
├── package.json           # Dependențe Node.js
└── README.md              # Acest fișier
```

## 🛠️ Instalare

### 1. Clone și instalare dependențe

```bash
cd shopify-cart-recovery
npm install
```

### 2. Configurare variabile de mediu

```bash
cp .env.example .env
```

Editează `.env` cu credențialele tale.

### 3. Creare tunnel NGROK (pentru webhook-uri)

```bash
ngrok http 3000
```

### 4. Pornire aplicație

```bash
npm start
```

## 🔧 Configurare Shopify

1. Creează aplicație în [Shopify Partners](https://partners.shopify.com/)
2. Configurează URL-urile cu NGROK
3. Obține API Key și API Secret
4. Instalează aplicația în magazinul tău

## 📊 Utilizare

Accesează `http://localhost:3000` și urmează pașii de instalare.

## 📄 Licență

MIT
