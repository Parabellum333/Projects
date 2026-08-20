# 🛍️ Shopify Upsell App - Aplicație de Upsell Post-Cumpărare

O aplicație Shopify completă pentru upsell post-cumpărare, similară cu ReConvert. După ce un client plasează o comandă, este redirecționat către o pagină de "Mulțumim" personalizată care afișează produse recomandate pe care le poate adăuga la comanda existentă cu un singur click.

## ⭐ Funcționalități Principale

### Pentru Clienți:
- **Pagină de Mulțumire Personalizabilă** - Titlu și subtitlu editabile
- **Produse Recomandate** - Afișare a până la 3 produse selectate de admin
- **Adăugare cu Un Click** - Buton "Adaugă la Comandă" pentru fiecare produs
- **Timer de Urgență** - Countdown pentru oferte limitate în timp
- **Design Responsive** - Funcționează perfect pe mobil și desktop

### Pentru Admin:
- **Dashboard Intuitiv** - Interfață simplă și ușor de utilizat
- **Configurare Produse** - Selectarea produselor recomandate din catalog
- **Editare Conținut** - Modificare titlu, subtitlu și durată timer
- **Statistici Detaliate** - Urmărire vânzări upsell, venituri totale, top produse
- **Resetare Statistici** - Opțiune de resetare a datelor

## 📁 Structura Proiectului

```
shopify-upsell-app/
├── app.js                      # Fișier principal Express
├── package.json                # Dependențe Node.js
├── .env.example                # Exemplu variabile de mediu
├── README.md                   # Documentație
│
├── routes/
│   ├── auth.js                 # Autentificare OAuth Shopify
│   ├── admin.js                # Dashboard admin
│   ├── thank-you.js            # Pagina de mulțumire
│   └── api.js                  # API endpoints
│
├── middleware/
│   └── verify-shopify.js       # Verificare autentificare
│
├── models/
│   └── database.js             # Model SQLite pentru date
│
├── views/
│   ├── login.ejs               # Pagina de login
│   ├── thank-you.ejs           # Pagina de mulțumire
│   └── admin/
│       └── dashboard.ejs       # Dashboard admin
│
├── public/
│   ├── css/
│   │   ├── style.css           # Stiluri generale & admin
│   │   └── thank-you.css       # Stiluri pagina mulțumire
│   └── js/
│       └── admin.js            # JavaScript admin
│
└── data/
    └── upsell.db               # Baza de date SQLite (generată automat)
```

## 🚀 Instalare și Configurare

### 1. Cerințe de Sistem
- Node.js v14+ instalat
- npm sau yarn
- Cont Shopify Partner (pentru creare aplicație)

### 2. Descărcare și Instalare Dependențe

```bash
cd shopify-upsell-app
npm install
```

### 3. Configurare Variabile de Mediu

Copiază fișierul `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env` cu următoarele informații:

```env
# Obținute din Shopify Partner Dashboard
SHOPIFY_API_KEY=tu_api_key_aici
SHOPIFY_API_SECRET=tu_api_secret_aici

# Scopuri necesare
SHOPIFY_SCOPES=read_products,write_orders,read_orders,write_checkouts

# URL-ul aplicației tale
APP_URL=http://localhost:3000

# Secret pentru sesiuni (generează unul aleatoriu)
SESSION_SECRET=upsell_app_secret_key_change_this_in_production

# Port server
PORT=3000
```

### 4. Pornire Aplicație

```bash
# Development mode (cu auto-reload)
npm run dev

# Production mode
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 🔧 Configurare în Shopify

### Pasul 1: Creare Aplicație în Shopify Partner

1. Mergi la [Shopify Partner Dashboard](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Completează informațiile de bază
4. La secțiunea **App setup**, configurează:
   - **App URL**: `http://localhost:3000` (sau domeniul tău în producție)
   - **Allowed redirection URL(s)**: `http://localhost:3000/auth/callback`

### Pasul 2: Obținere Credentials

După crearea aplicației, vei primi:
- **API Key** (Client ID)
- **API Secret Key**

Adaugă aceste valori în fișierul `.env`

### Pasul 3: Instalare pe Magazin

1. Deschide aplicația în browser: `http://localhost:3000`
2. Introdu numele magazinului tău (ex: `magazinul-tau.myshopify.com`)
3. Autorizează aplicația să acceseze datele magazinului
4. Vei fi redirecționat către dashboard-ul admin

### Pasul 4: Configurare Redirecționare Checkout

Pentru ca pagina de upsell să fie afișată după o comandă:

1. În **Shopify Admin**, mergi la **Settings → Checkout**
2. Derulează până la secțiunea **Order processing**
3. La **Additional scripts**, adaugă codul următor:

```liquid
<script>
// Redirecționare către pagina de upsell după comandă
window.addEventListener('load', function() {
  if (window.location.pathname.includes('/thank_you')) {
    var orderId = '{{ order.id }}';
    var orderName = '{{ order.name }}';
    var totalPrice = '{{ total_price | money_without_currency }}';
    var currency = '{{ currency }}';
    
    setTimeout(function() {
      window.location.href = 'https://YOUR_APP_URL/thank-you?order_id=' + orderId + '&order_name=' + orderName + '&total_price=' + totalPrice + '&currency=' + currency + '&shop={{ shop.domain }}';
    }, 1000);
  }
});
</script>
```

**Important**: Înlocuiește `YOUR_APP_URL` cu URL-ul real al aplicației tale!

### Pasul 5: Configurare Produse Recomandate

1. Accesează dashboard-ul admin al aplicației
2. Selectează până la 3 produse din lista afișată
3. Editează titlul și subtitlul paginii
4. Setează durata timer-ului de urgență (în minute)
5. Salvează configurația

## 📊 Utilizare API

Aplicația expune mai multe endpoint-uri API:

### Adăugare Produs la Comandă
```
POST /api/add-to-order
Content-Type: application/json

{
  "orderId": 123456789,
  "productId": 987654321,
  "variantId": 111222333,
  "quantity": 1
}
```

### Obținere Statistici
```
GET /api/stats
```

### Obținere Produse
```
GET /api/products
```

## 🗄️ Baza de Date

Aplicația folosește SQLite pentru stocare locală. Tabele create:

- **shops** - Informații despre magazinele instalate
- **configs** - Configurații pentru fiecare shop (titluri, produse, timer)
- **upsells** - Istoric upsell-uri (produse vândute, venituri)

Fișierul bazei de date este creat automat în `data/upsell.db`

## 🎨 Personalizare Design

Poți personaliza designul modificând fișierele CSS:

- `public/css/style.css` - Stiluri pentru login și admin
- `public/css/thank-you.css` - Stiluri pentru pagina de mulțumire

Template-urile EJS pot fi modificate în folderul `views/`

## 🔐 Securitate

- Autentificare OAuth 2.0 cu Shopify
- Verificare HMAC pentru webhook-uri
- Sesiuni securizate cu cookie-parser
- Token-uri de acces stocate în sesiune

## 📝 Note Importante

1. **Draft Orders**: Produsele upsell sunt create ca "Draft Orders" în Shopify. Clientul va primi un email cu link pentru plata produsului adițional.

2. **One-Page Checkout**: Pentru o experiență optimă, activează One-Page Checkout în setările Shopify.

3. **HTTPS în Producție**: În mediul de producție, asigură-te că aplicația rulează peste HTTPS pentru securitate maximă.

4. **Rate Limiting**: Shopify are limite de rate pentru API. Aplicația gestionează aceste limite, dar evită request-uri excesive.

## 🐛 Depanare

### Eroare la autentificare
- Verifică dacă API Key și API Secret sunt corecte în `.env`
- Asigură-te că URL-ul de redirect este configurat corect în Shopify Partner

### Pagina de mulțumire nu se încarcă
- Verifică dacă scriptul din checkout este corect configurat
- Asigură-te că ORDER_ID este transmis corect în URL

### Produsele nu apar
- Verifică dacă ai selectat produse în dashboard-ul admin
- Asigură-te că produsele sunt active în Shopify

## 📄 Licență

MIT License - liber pentru utilizare comercială și modificare.

## 👨‍💻 Contribuție

Contribuțiile sunt binevenite! Te rugăm să:
1. Fork-uiești proiectul
2. Creezi un branch pentru feature-ul tău
3. Faci commit la modificări
4. Deschizi un Pull Request

## 📞 Suport

Pentru întrebări sau probleme, deschide un issue în repository sau contactează dezvoltatorul.

---

**Creat cu ❤️ pentru comunitatea Shopify**
