# Shopify Returns Management App

O aplicație completă pentru gestionarea automată a retururilor și rambursărilor în Shopify.

## 📦 Funcționalități

### Pentru Admin:
- **Dashboard** cu statistici complete (total retururi, sume rambursate, produse returnate)
- **Gestionare cereri de retur** (aprobare/respingere)
- **Generare automată etichete PDF** pentru retur
- **Notificări email** către furnizori
- **Procesare rambursări** direct în Shopify
- **Reguli automate** configurabile (ex: retur gratuit pentru comenzi > 200 lei)

### Pentru Client:
- **Portal self-service** pentru gestionarea retururilor
- **Vizualizare istoric comenzi** și cereri de retur
- **Formular simplu** de solicitare retur
- **Descărcare etichetă** de retur (PDF)
- **Urmărire status** retur în timp real

## 🛠️ Tehnologii Utilizate

- **Backend:** Node.js + Express
- **Frontend:** EJS + CSS
- **Bază de date:** SQLite (better-sqlite3)
- **Autentificare:** Shopify OAuth 2.0
- **Generare PDF:** pdfkit
- **Email:** nodemailer
- **Shopify API:** @shopify/shopify-api

## 📁 Structura Proiectului

```
shopify-returns-app/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependințe și configurații
├── .env.example          # Variabile de mediu (template)
├── config/
│   ├── database.js       # Configurare SQLite
│   └── shopify.js        # Configurare Shopify API
├── models/
│   ├── Shop.js           # Model magazin
│   ├── ReturnRequest.js  # Model cerere retur
│   └── ReturnRule.js     # Model reguli retur
├── routes/
│   ├── auth.js           # Rute autentificare OAuth
│   ├── admin.js          # Rute panou administrare
│   └── customer.js       # Rute portal client
├── services/
│   ├── PDFGenerator.js   # Generare etichete PDF
│   ├── EmailService.js   # Trimitere email-uri
│   └── ShopifyService.js # Integrare Shopify API
├── middleware/
│   └── auth.js           # Middleware autentificare
├── views/
│   ├── admin/
│   │   ├── dashboard.ejs
│   │   └── return-detail.ejs
│   ├── customer/
│   │   ├── portal.ejs
│   │   ├── request-return.ejs
│   │   ├── confirmation.ejs
│   │   └── return-status.ejs
│   └── partials/
│       └── header.ejs
└── public/
    ├── css/
    │   └── style.css
    └── labels/           # Etichete PDF generate
```

## 🚀 Instalare

### 1. Clone și instalare dependințe

```bash
cd shopify-returns-app
npm install
```

### 2. Configurare variabile de mediu

Copiați `.env.example` în `.env` și completați cu datele voastre:

```bash
cp .env.example .env
```

Editați `.env`:

```env
# Shopify API Configuration
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_orders,write_orders,read_products,write_products,read_customers,write_refunds
SHOPIFY_HOST_NAME=localhost:3000

# Database
DATABASE_PATH=./data/returns.db

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SUPPLIER_EMAIL=supplier@example.com

# App Secret
APP_SECRET=your_random_secret_key_min_32_chars

# Return Rules
FREE_RETURN_THRESHOLD=200
CURRENCY=RON
```

### 3. Obținere credențiale Shopify

1. Mergeți la [Shopify Partners](https://partners.shopify.com/)
2. Creați o aplicație nouă
3. Obțineți API Key și API Secret
4. Configurați URL-urile de redirect:
   - Callback URL: `http://localhost:3000/auth/callback`

### 4. Pornire aplicație

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Aplicația va fi disponibilă la: `http://localhost:3000`

## 📖 Utilizare

### Pentru Magazine (Admin):

1. **Instalare aplicație:**
   - Accesați `http://localhost:3000`
   - Introduceți domeniul magazinului (ex: `mystore.myshopify.com`)
   - Autorizați aplicația în Shopify

2. **Dashboard:**
   - Vizualizați statistici generale
   - Gestionați cererile de retur
   - Configurați reguli automate

3. **Procesare retur:**
   - Aprobați sau respingeți cereri
   - Generați etichete PDF automat
   - Procesează rambursări în Shopify

### Pentru Clienți:

1. **Acces portal:**
   - Link către portal: `/customer?shop=mystore.myshopify.com&customer_id=123`

2. **Solicitare retur:**
   - Selectați comanda
   - Alegeți produsele de returnat
   - Specificați motivul
   - Trimiteți cererea

3. **Urmărire:**
   - Descărcați eticheta de retur (după aprobare)
   - Verificați statusul cererii

## ⚙️ Reguli Automate

Puteți configura reguli pentru automatizarea procesului:

- **order_total_gte**: Retur gratuit pentru comenzi >= X lei
- **order_total_lte**: Retur gratuit pentru comenzi <= X lei
- **order_total_gt**: Retur gratuit pentru comenzi > X lei
- **order_total_lt**: Retur gratuit pentru comenzi < X lei

Exemplu: Pentru comenzi peste 200 RON, returul este gratuit.

## 🔒 Securitate

- Autentificare OAuth 2.0 cu Shopify
- Session management securizat
- Validare input pe server
- Protected routes prin middleware

## 📊 API Endpoints

### Admin
- `GET /admin` - Dashboard
- `GET /admin/returns/:id` - Detalii retur
- `POST /admin/returns/:id/approve` - Aprobare retur
- `POST /admin/returns/:id/reject` - Respingere retur
- `POST /admin/returns/:id/refund` - Procesare rambursare
- `POST /admin/rules` - Creare regulă
- `DELETE /admin/rules/:id` - Ștergere regulă

### Customer
- `GET /customer` - Portal client
- `GET /customer/request/:orderId` - Formular retur
- `POST /customer/submit` - Submitere cerere retur
- `GET /customer/returns/:requestId` - Status retur
- `GET /customer/label/:requestId` - Descărcare etichetă

## 🧪 Testare

Pentru testare fără cont Shopify real:

1. Completați `.env` cu valori dummy
2. Accesați `/admin?shop=test-store.myshopify.com`
3. Pentru demo customer portal: `/customer?shop=test-store.myshopify.com&customer_id=1`

## 📝 License

MIT

## 👨‍💻 Contribuție

Contribuțiile sunt binevenite! Vă rugăm să creați un pull request.

## 📞 Support

Pentru suport tehnic, deschideți un issue în repository.
