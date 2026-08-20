# Shopify Supplier Performance Monitor

O aplicație Shopify pentru monitorizarea performanței furnizorilor.

## Funcționalități

- **Gestiune Furnizori**: Adaugă, editează și șterge furnizorii cu care lucrezi
- **Înregistrare Comenzi**: Pentru fiecare comandă, înregistrează furnizorul, timpul de livrare și dacă au existat probleme
- **Dashboard Interactiv**: 
  - Timp mediu de livrare (zile)
  - Rata de comenzi cu probleme (%)
  - Cost mediu per comandă
  - Scor general (0-100) calculat automat
- **Comparare Furnizori**: Compară performanța între diferiți furnizori
- **Sistem de Alertă**: Primești alerte când un furnizor are performanță sub pragurile setate
- **Export CSV**: Descarcă rapoarte complete în format CSV
- **Integrare Shopify**: Sincronizare cu comenzile din magazinul tău Shopify

## Cerințe Tehnice

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Autentificare**: Shopify OAuth 2.0
- **Baza de date**: SQLite
- **Integrare**: Shopify Admin API

## Instalare

### 1. Clonează repository-ul

```bash
cd shopify-supplier-performance
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează cu datele tale:

```bash
cp .env.example .env
```

Editează `.env`:

```env
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_orders,read_products,write_products,read_inventory
SHOPIFY_SHOP_URL=your-shop.myshopify.com

HOST=http://localhost:3000
SESSION_SECRET=your_session_secret_here
PORT=3000

DATABASE_PATH=./database/suppliers.db

DEFAULT_DELIVERY_THRESHOLD=14
DEFAULT_PROBLEM_RATE_THRESHOLD=20
```

### 4. Obține credențialele Shopify API

1. Mergi la [Shopify Partners Dashboard](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Configurează URL-urile de redirect:
   - Callback URL: `http://localhost:3000/auth/callback`
4. Copiază API Key și API Secret în fișierul `.env`

### 5. Pornește aplicația

```bash
npm start
```

Sau pentru development cu auto-reload:

```bash
npm run dev
```

Aplicația va fi disponibilă la `http://localhost:3000`

## Utilizare

### Autentificare

1. Deschide aplicația în browser
2. Introdu URL-ul magazinului tău Shopify (ex: `magazinul-tau.myshopify.com`)
3. Autorizează aplicația în Shopify

### Adăugare Furnizori

1. Navighează la secțiunea "Furnizori"
2. Click pe "Adaugă Furnizor Nou"
3. Completează informațiile despre furnizor

### Înregistrare Comenzi

1. Navighează la secțiunea "Comenzi"
2. Click pe "Adaugă Comandă Nouă"
3. Selectează furnizorul și completează detaliile comenzii
4. Specifică dacă au existat probleme cu livrarea

### Dashboard

Dashboard-ul afișează:
- Carduri pentru fiecare furnizor cu metrici cheie
- Scorul general calculat automat
- Alertele necitite
- Buton pentru verificarea performanței

### Comparare Furnizori

Secțiunea "Comparare" oferă:
- Tabel comparativ cu toți furnizorii
- Grafice cu scorurile generale
- Grafice cu timpii de livrare
- Grafice cu ratele de probleme

### Export Rapoarte

Click pe "Export CSV" pentru a descărca un raport complet cu:
- Toți furnizorii
- Metricile de performanță
- Scorurile calculate

## Calcul Scor

Scorul general (0-100) este calculat astfel:

- **Timp de livrare (40 puncte)**: Cu cât mai rapid, cu atât mai bine
- **Rata de probleme (40 puncte)**: Cu cât mai puține probleme, cu atât mai bine
- **Volum comenzi (20 puncte)**: Mai multe comenzi = mai multă fiabilitate

## Praguri Alertă

Poți configura praguri personalizate pentru alerte:
- **Timp mediu de livrare**: Implicit 14 zile
- **Rata de probleme**: Implicit 20%

## Structura Fișiere

```
shopify-supplier-performance/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependențe Node.js
├── .env.example          # Template variabile de mediu
├── README.md             # Documentație
├── config/
│   └── shopify.js        # Configurare Shopify API
├── database/
│   └── init.js           # Inițializare bază de date SQLite
├── models/
│   ├── Shop.js           # Model Magazin
│   ├── Supplier.js       # Model Furnizor
│   ├── Order.js          # Model Comandă
│   └── Alert.js          # Model Alertă
├── routes/
│   ├── auth.js           # Rute autentificare OAuth
│   ├── admin.js          # Rute panou administrare
│   └── api.js            # Rute API
├── views/
│   ├── home.ejs          # Pagina de start
│   ├── dashboard.ejs     # Dashboard principal
│   ├── compare.ejs       # Comparare furnizori
│   ├── alerts.ejs        # Listă alerte
│   ├── suppliers/
│   │   ├── index.ejs     # Listă furnizori
│   │   └── edit.ejs      # Editare furnizor
│   └── orders/
│       ├── index.ejs     # Listă comenzi
│       └── edit.ejs      # Editare comandă
└── public/
    └── css/
        └── style.css     # Stiluri CSS
```

## Securitate

- Autentificare prin Shopify OAuth 2.0
- Token-uri stocate securizat în baza de date
- Validare HMAC pentru callback-uri OAuth

## License

MIT

## Support

Pentru suport sau întrebări, te rugăm să deschizi un issue în repository.
