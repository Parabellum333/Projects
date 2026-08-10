# 🛒 Shopify Sales Notifications App

O aplicație Shopify care afișează notificări de vânzări în timp real, similară cu Just Sold sau Fomo. Aceste notificări creează un sentiment de urgență și social proof, crescând conversiile magazinului tău.

## ✨ Funcționalități

- **Notificări în timp real**: Afișează popup-uri când cineva cumpără un produs
- **Text personalizabil**: Configurează mesajul cu placeholder-e: `{customer}`, `{product}`, `{time}`, `{quantity}`
- **Design flexibil**: Alege culorile, emoji-ul și poziția notificărilor
- **Sincronizare automată**: Preia comenzile recente din Shopify API
- **ScriptTag Integration**: Injectează automat widget-ul în tema Shopify
- **Dashboard intuitiv**: Interfață admin ușor de utilizat
- **Randomizare inteligentă**: Notificările apar aleatoriu pentru un aspect natural

## 📁 Structura Proiectului

```
shopify-sales-notifications/
├── app.js                      # Entry point al aplicației
├── package.json                # Dependințe Node.js
├── .env.example                # Variabile de mediu (copiază în .env)
├── README.md                   # Documentație
├── config/
│   ├── database.js             # Configurare SQLite
│   └── shopify.js              # Configurare Shopify API
├── models/
│   ├── Shop.js                 # Model pentru magazine
│   ├── Setting.js              # Model pentru setări
│   └── NotificationCache.js    # Model pentru cache notificări
├── routes/
│   ├── auth.js                 # OAuth 2.0 autentificare
│   ├── dashboard.js            # Dashboard și setări
│   └── widget.js               # Widget JavaScript injectat
├── services/
│   └── ShopifyService.js       # Servicii Shopify API
├── views/
│   ├── install.ejs             # Pagină de instalare
│   └── dashboard.ejs           # Dashboard admin
└── public/
    └── css/
        └── admin.css           # Stiluri pentru admin
```

## 🚀 Instalare

### 1. Clonează repository-ul

```bash
git clone <repository-url>
cd shopify-sales-notifications
```

### 2. Instalează dependințele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază `.env.example` în `.env` și completează cu datele tale:

```bash
cp .env.example .env
```

Editează `.env`:

```env
# Shopify API Credentials (obține din Shopify Partner Dashboard)
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_orders,read_products,write_script_tags,write_theme
SHOPIFY_HOST_NAME=localhost:3000

# Session Secret (generează unul sigur)
SESSION_SECRET=your_unique_session_secret_here

# Database
DATABASE_PATH=./data/shopify_notifications.db

# App URL
APP_URL=http://localhost:3000
```

### 4. Creează o aplicație în Shopify Partner Dashboard

1. Mergi la [Shopify Partner Dashboard](https://partners.shopify.com/)
2. Creează o aplicație nouă
3. Configurează OAuth redirect URL: `http://localhost:3000/auth/callback`
4. Copiază API Key și API Secret în `.env`

### 5. Pornește aplicația

```bash
npm start
```

Sau pentru development cu auto-reload:

```bash
npm run dev
```

Accesează `http://localhost:3000` în browser.

## 📖 Utilizare

### Instalare în Magazin Shopify

1. Deschide aplicația în browser
2. Introdu domeniul magazinului tău Shopify (ex: `nume-magazin.myshopify.com`)
3. Click pe "Instalează Aplicația"
4. Autorizează accesul în Shopify
5. Vei fi redirecționat către dashboard

### Configurare Notificări

În dashboard poți:

1. **Activa/Dezactiva** notificările
2. **Personaliza textul** folosind placeholder-e:
   - `{customer}` - Numele clientului
   - `{product}` - Numele produsului
   - `{time}` - Timpul scurs de la cumpărare
   - `{quantity}` - Cantitatea cumpărată
3. **Alege emoji-ul** pentru notificări
4. **Configurează culorile** (fundal și text)
5. **Setează timpul de afișare** (în milisecunde)
6. **Alege poziția** (stânga/dreapta sus/jos)
7. **Activează imaginile** produselor

### Instalare Widget în Temă

După configurare:

1. Click pe "Instalează Script în Temă"
2. Aplicația va adăuga automat un ScriptTag în magazinul tău
3. Widget-ul va începe să afișeze notificări în 3 secunde

Pentru a elimina widget-ul:
1. Click pe "Elimină Script din Temă"

### Sincronizare Comenzi

- La prima instalare, comenzile recente sunt sincronizate automat
- Poți sincroniza manual oricând cu butonul "Sincronizează Comenzi"
- Comenzile sunt stocate local în baza de date SQLite

## 🔧 API Endpoints

### Publice

- `GET /widget.js?shop={shop_domain}` - Returnează codul JavaScript al widget-ului
- `GET /dashboard/api/notifications?shop={shop_domain}` - API pentru datele notificărilor

### Admin (necesită autentificare)

- `GET /dashboard` - Dashboard principal
- `POST /dashboard/settings` - Salvează setările
- `POST /dashboard/sync-orders` - Sincronizează comenzile manual
- `POST /dashboard/install-script` - Instalează ScriptTag
- `POST /dashboard/remove-script` - Elimină ScriptTag

## 🗄️ Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

### `shops`
- `id` - ID unic
- `shop_domain` - Domeniul magazinului
- `shop_name` - Numele magazinului
- `access_token` - Token de acces Shopify
- `scope` - Scope-uri autorizate

### `settings`
- `shop_id` - Referință la magazin
- `enabled` - Status activare
- `notification_text` - Textul notificării
- `emoji` - Emoji personalizat
- `bg_color` - Culoare fundal
- `text_color` - Culoare text
- `display_time` - Timp afișare (ms)
- `position` - Poziție pe ecran
- `show_image` - Afișare imagine
- `max_notifications` - Număr maxim de notificări

### `notifications_cache`
- `shop_id` - Referință la magazin
- `order_id` - ID comanda
- `customer_name` - Nume client
- `product_name` - Nume produs
- `product_image` - URL imagine
- `variant_title` - Titlu variantă
- `quantity` - Cantitate
- `total_price` - Preț total
- `created_at` - Data cumpărării

### `script_tags`
- `shop_id` - Referință la magazin
- `shopify_script_tag_id` - ID ScriptTag Shopify
- `src` - URL script
- `event` - Eveniment trigger

## 🎨 Exemplu Notificare

```
🛒 [Imagine] Andrei Popescu a cumpărat Tricou Premium acum 5 minute
```

## 🔐 Securitate

- Token-urile de acces sunt stocate criptat în baza de date
- Session secret trebuie schimbat în producție
- Validare domeniu Shopify înainte de OAuth
- HTTPS recomandat în producție

## 📝 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rog să:

1. Fork-uiești repository-ul
2. Creezi un branch pentru feature-ul tău (`git checkout -b feature/AmazingFeature`)
3. Commit la modificări (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschizi un Pull Request

## 📞 Suport

Pentru întrebări sau probleme, te rog să deschizi un issue în repository.

---

**Creat cu ❤️ pentru comercianții Shopify**
