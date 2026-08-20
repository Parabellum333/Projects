# Shopify Subscription App

O aplicație Shopify completă pentru gestionarea abonamentelor recurente, similară cu Recharge sau Appstle.

## 🌟 Funcționalități

### Pentru Admin (Magazin)
- **Dashboard** - Vizualizare MRR (Monthly Recurring Revenue), abonamente active, produse cu abonament
- **Gestiune Produse** - Activează/dezactivează opțiunea de abonament pentru orice produs
- **Frecvențe Flexibile** - Lunar, săptămânal, la 2 săptămâni
- **Discounturi** - Configurează discount pentru abonamente (implicit 10%)
- **Gestiune Abonamente** - Vezi, pauzează, reia, anulează abonamente
- **Logs** - Istoric complet al acțiunilor pe fiecare abonament

### Pentru Client (Portal)
- **Vizualizare Abonamente** - Toate abonamentele active ale clientului
- **Pauză Abonament** - Suspendă temporar livrările
- **Anulare Abonament** - Anulează abonamentul oricând
- **Schimbare Frecvență** - Modifică frecvența de livrare
- **Reluare Abonament** - Reactivează abonamentul paused

## 🏗️ Arhitectură Tehnică

### Backend
- **Node.js** + **Express** - Server web
- **SQLite** - Baza de date (ușor de migrat la PostgreSQL/MySQL)
- **Shopify API** - Integrare cu produse, clienți, comenzi
- **Shopify Billing API** - Facturare recurentă prin Selling Plans
- **node-cron** - Job-uri planificate pentru procesarea abonamentelor

### Frontend
- **EJS** - Template engine pentru admin și portal
- **CSS** - Stiluri moderne, responsive

### Autentificare
- **Shopify OAuth 2.0** - Autentificare securizată

## 📁 Structura Proiectului

```
shopify-subscription-app/
├── app.js                 # Entry point principal
├── package.json           # Dependențe Node.js
├── .env.example          # Variabile de mediu (template)
├── config/
│   ├── database.js       # Configurare SQLite
│   └── shopify.js        # Configurare Shopify API
├── models/
│   ├── Shop.js           # Model magazin
│   ├── Subscription.js   # Model abonament
│   ├── Customer.js       # Model client
│   └── SubscriptionProduct.js # Model produs cu abonament
├── routes/
│   ├── auth.js           # Rute autentificare OAuth
│   ├── admin.js          # Rute dashboard admin
│   ├── portal.js         # Rute portal client
│   └── widget.js         # Widget JavaScript pentru storefront
├── services/
│   ├── ShopifyService.js # Serviciu integrare Shopify
│   └── SubscriptionService.js # Logică business abonamente
├── middleware/
│   └── auth.js           # Middleware autentificare
├── views/
│   ├── admin/
│   │   ├── login.ejs     # Pagină login
│   │   ├── dashboard.ejs # Dashboard admin
│   │   ├── products.ejs  # Gestiune produse
│   │   └── subscriptions.ejs # Listă abonamente
│   └── portal/
│       └── dashboard.ejs # Portal client
└── public/
    └── css/
        └── style.css     # Stiluri globale
```

## 🚀 Instalare

### 1. Clone și instalare dependențe

```bash
cd shopify-subscription-app
npm install
```

### 2. Configurare variabile de mediu

```bash
cp .env.example .env
```

Editează `.env` cu datele tale:

```env
# Shopify Configuration
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders,write_subscriptions,read_subscriptions
SHOPIFY_HOST_NAME=localhost:3000
SHOPIFY_APP_URL=https://your-app-url.ngrok.io

# App Configuration
PORT=3000
SESSION_SECRET=your_session_secret_here_change_in_production
DATABASE_PATH=./data/subscriptions.db

# Subscription Settings
DEFAULT_DISCOUNT_PERCENT=10
SUPPORTED_FREQUENCIES=weekly,bimonthly,monthly
```

### 3. Obține credențiale Shopify

1. Mergi la [Shopify Partners](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Configurează URL-urile:
   - App URL: `https://your-domain.ngrok.io`
   - Allowed redirection URL(s): `https://your-domain.ngrok.io/auth/callback`
4. Copiază API Key și API Secret în `.env`

### 4. Pornire aplicație

```bash
# Development
npm run dev

# Production
npm start
```

Aplicația va rula pe `http://localhost:3000`

## 📦 Utilizare

### Pentru Merchant (Admin)

1. **Login**: Accesează `/auth/login` și introdu domain-ul Shopify
2. **Dashboard**: Vezi MRR, abonamente active, statistici
3. **Produse**: Activează abonamente pentru produse
4. **Abonamente**: Gestionează abonamentele clienților

### Pentru Client (Portal)

Portalul este accesibil prin:
```
/portal?customerId={customer_id}&shop={shop_domain}
```

Poate fi integrat în contul clientului din Shopify prin:
- Link în email-uri
- Buton în tema Shopify
- Page custom în Shopify

### Widget pentru Product Page

Adaugă în tema Shopify (product.liquid):

```html
<script src="https://your-app-url.com/widget/widget.js?shop={{ shop.domain }}&productId={{ product.id }}"></script>
```

Acesta va afișa selectorul: "One-time purchase" vs "Subscribe & save X%"

## 🔐 Scopes Necesare

În Shopify Partner Dashboard, configurează următoarele scope-uri:

```
read_products, write_products
read_orders, write_orders
read_customers, write_customers
write_subscriptions, read_subscriptions
```

## 💳 Integrare Billing

Aplicația folosește **Shopify Selling Plans** pentru facturare recurentă:

1. Când un client selectează abonamentul, se creează un Selling Plan Group
2. La checkout, Shopify gestionează contractul de abonament
3. Facturarea automată este gestionată de Shopify

## ⏰ Job-uri Planificate

Aplicația include un cron job care rulează zilnic la miezul nopții:

```javascript
cron.schedule('0 0 * * *', async () => {
  // Procesează abonamentele datorate
  // Actualizează next_charge_date
  // Trimite notificări (de implementat)
});
```

## 🛠️ Extensii Viitoare

- [ ] Email notifications (pause, cancel, upcoming charge)
- [ ] Webhooks Shopify pentru sync automat
- [ ] Analytics avansat (churn rate, LTV)
- [ ] Integrare Stripe ca fallback
- [ ] Multi-currency support
- [ ] Prorate upgrades/downgrades
- [ ] Trial periods
- [ ] Dunning management (failed payments)

## 📝 License

MIT

## 👨‍💻 Contribuție

1. Fork repo
2. Creează branch (`git checkout -b feature/nume-feature`)
3. Commit changes (`git commit -m 'Add feature'`)
4. Push (`git push origin feature/nume-feature`)
5. Deschide Pull Request

## 🆘 Suport

Pentru întrebări sau probleme, deschide un issue în repository.
