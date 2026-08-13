# Bill Reminder SaaS

O aplicație web Micro-SaaS pentru memento-uri automate de plată facturi.

## 🚀 Funcționalități

- **Memento-uri Automate**: Trimite email-uri prietenoase la 3, 7 și 14 zile după scadența facturilor
- **Integrare Stripe**: Acceptă plăți online prin Stripe Checkout
- **Integrare PayPal**: Acceptă plăți online prin PayPal
- **Plăți Manuale**: Definește facturi cu plată manuală fără integrare
- **Dashboard Complet**: Vezi toate facturile și statusul lor
- **Export CSV**: Descarcă rapoarte cu toate facturile
- **Abonament**: $10/lună pentru funcționalități nelimitate

## 🛠️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Baza de Date**: SQLite
- **Email**: Nodemailer
- **Cron Jobs**: node-cron
- **Plăți**: Stripe API, PayPal API

## 📁 Structura Proiectului

```
bill-reminder-saas/
├── app.js                 # Aplicația principală
├── package.json           # Dependințe
├── .env.example          # Variabile de mediu
├── config/
│   └── database.js       # Configurare SQLite
├── routes/
│   ├── auth.js           # Autentificare
│   ├── dashboard.js      # Dashboard & facturi
│   └── payment.js        # Webhook-uri plată
├── services/
│   ├── emailService.js   # Serviciu email
│   ├── reminderService.js # Memento-uri automate
│   ├── stripeService.js  # Integrare Stripe
│   └── paypalService.js  # Integrare PayPal
├── views/
│   ├── index.ejs         # Landing page
│   ├── auth/             # Login & Register
│   ├── dashboard/        # Dashboard views
│   ├── payment/          # Payment success/cancel
│   └── partials/         # Header partial
└── public/
    ├── css/style.css     # Styles
    └── js/main.js        # JavaScript
```

## ⚙️ Instalare

### 1. Clone și instalare dependințe

```bash
cd bill-reminder-saas
npm install
```

### 2. Configurare variabile de mediu

Copiază `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env` cu cheile tale API:

```env
PORT=3000
DATABASE_PATH=./database.sqlite
SESSION_SECRET=your-secret-key

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...

# PayPal
PAYPAL_CLIENT_ID=your_client_id
PAYPAL_CLIENT_SECRET=your_secret
PAYPAL_MODE=sandbox

# Email (Gmail exemplu)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@billreminder.com

APP_URL=http://localhost:3000
```

### 3. Pornire aplicație

```bash
# Development
npm run dev

# Production
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 📧 Configurare Email

Pentru Gmail:
1. Activează 2FA pe contul tău Google
2. Generează o "App Password" din setările contului
3. Folosește acea parolă în `.env`

## 💳 Configurare Stripe

1. Creează cont pe [Stripe Dashboard](https://dashboard.stripe.com/)
2. Obține cheile API din secțiunea Developers
3. Pentru webhook, configurează endpoint-ul: `https://yourdomain.com/payment/stripe/webhook`

## 💳 Configurare PayPal

1. Creează cont pe [PayPal Developer](https://developer.paypal.com/)
2. Creează o aplicație și obține Client ID și Secret
3. Folosește modul `sandbox` pentru testare

## 🔔 Memento-uri Automate

Sistemul verifică automat facturile restante zilnic la ora 9:00 și trimite:
- Primul memento la 3 zile după scadență
- Al doilea memento la 7 zile după scadență
- Al treilea memento la 14 zile după scadență

## 📊 Dashboard

După autentificare, utilizatorii pot:
- Vedea statistici cu facturile (total, pending, paid, overdue)
- Adăuga facturi noi
- Edita facturi existente
- Genera link-uri de plată
- Marca facturi ca plătite
- Exporta datele în CSV

## 💰 Prețuri

Abonamentul este de **$10/lună** și include:
- Facturi nelimitate
- Memento-uri automate
- Integrare Stripe & PayPal
- Export CSV
- Suport prin email

## 🔐 Securitate

- Parolele sunt hashuite cu bcrypt
- Sesiuni securizate
- CSRF protection
- Input validation

## 📝 License

MIT

## 👨‍💻 Autor

Bill Reminder SaaS Team

---

**Notă**: Aceasta este o aplicație demo. Pentru producție, asigură-te că:
- Folosești HTTPS
- Configurezi corect webhook-urile
- Implementezi rate limiting
- Faci backup regulat la baza de date
