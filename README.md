# Price Tracker - Chrome Extension & Backend

O extensie Chrome completă pentru urmărirea prețurilor pe site-uri de e-commerce, cu backend pentru sincronizare și monitorizare automată.

## 🎯 Funcționalități

### Extensie Chrome
- **Extragere automată a prețului** de pe pagina curentă
- **Suport multi-site**: eMAG, Amazon (RO, DE, UK), OLX și alte site-uri
- **Salvare în chrome.storage** local
- **Istoric prețuri** cu grafice interactive
- **Notificări** când prețul scade
- **Dashboard vizual** cu statistici și filtrare

### Backend Node.js
- **API REST** pentru sincronizare
- **Bază de date SQLite** pentru stocare persistentă
- **Verificare automată** periodică a prețurilor
- **Scraper inteligent** pentru multiple site-uri
- **Cron jobs** pentru monitorizare continuă

## 📁 Structura Proiectului

```
price-tracker/
├── chrome-extension/          # Extensia Chrome
│   ├── manifest.json          # Manifest V3
│   ├── background.js          # Service worker
│   ├── content.js             # Content script
│   ├── popup.html             # Interfață popup
│   ├── popup.js               # Logică popup
│   ├── dashboard.html         # Dashboard
│   ├── dashboard.js           # Logică dashboard
│   ├── dashboard.css          # Stiluri dashboard
│   └── icons/                 # Iconițe extensie
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
│
└── backend/                   # Backend Node.js
    ├── server.js              # Server Express
    ├── init-db.js             # Inițializare DB
    ├── package.json           # Dependințe
    ├── .env.example           # Variabile de mediu
    └── data/                  # Baza de date SQLite
        └── price-tracker.db
```

## 🚀 Instalare

### Extensia Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `chrome-extension`
5. Extensia este acum instalată! 🎉

### Backend

```bash
cd backend

# Instalează dependințele
npm install

# Copiază fișierul de configurare
cp .env.example .env

# Inițializează baza de date
npm run init-db

# Pornește serverul
npm start
```

Serverul va rula pe `http://localhost:3000`

## 🔧 Configurare

### Variabile de Mediu (.env)

```env
PORT=3000                    # Portul serverului
NODE_ENV=development         # Mediul (development/production)
DATABASE_PATH=./data/price-tracker.db  # Locația bazei de date
EXTENSION_ID=your-id-here    # ID-ul extensiei (opțional)
PRICE_CHECK_INTERVAL=60      # Interval verificare prețuri (minute)
ENABLE_NOTIFICATIONS=true    # Activare notificări
```

## 📖 Utilizare

### Salvarea unui Produs

1. Navighează către o pagină de produs (eMAG, Amazon, OLX, etc.)
2. Click pe iconița extensiei în bara de instrumente
3. Apasă **💾 Salvează produsul curent**
4. Produsul este acum urmărit!

### Vizualizarea Dashboard-ului

1. Click pe iconița extensiei
2. Apasă **📊 Deschide Dashboard**
3. Vezi toate produsele urmărite cu:
   - Preț curent și istoric
   - Grafice de evoluție
   - Statistici și economii potențiale

### Notificări

Când prețul unui produs scade, vei primi o notificare Chrome cu:
- Numele produsului
- Prețul vechi și nou
- Suma economisită

## 🌐 API Backend

### Endpoint-uri Disponibile

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/api/products` | Listează toate produsele |
| POST | `/api/products` | Salvează/un produs nou |
| DELETE | `/api/products/:id` | Șterge un produs |
| GET | `/api/products/:id/history` | Istoric prețuri |
| POST | `/api/check-price` | Verifică prețul unei URL |
| POST | `/api/sync` | Sincronizează produse din extensie |
| GET | `/health` | Health check |

### Exemple de Utilizare

```bash
# Obține toate produsele
curl http://localhost:3000/api/products

# Salvează un produs
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.emag.ro/product-x",
    "title": "Produs Exemplu",
    "price": 99.99,
    "currency": "RON"
  }'

# Verifică prețul unei pagini
curl -X POST http://localhost:3000/api/check-price \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.emag.ro/product-x"}'
```

## 🛠️ Dezvoltare

### Extensie Chrome

Pentru dezvoltare cu hot-reload:
1. Instalează [Extensions Reloader](https://chrome.google.com/webstore/detail/extensions-reloader/fimgfedafeadlieiabdeeaodndnlbhid)
2. Modifică fișierele în `chrome-extension/`
3. Extensia se va reîncărca automat

### Backend

```bash
# Rulează în development mode cu auto-reload
npm run dev
```

## 📊 Site-uri Suportate

| Site | Detectare Preț | Detectare Titlu |
|------|----------------|-----------------|
| eMAG.ro | ✅ | ✅ |
| Amazon.com | ✅ | ✅ |
| Amazon.de | ✅ | ✅ |
| Amazon.co.uk | ✅ | ✅ |
| OLX.ro | ✅ | ✅ |
| Alte site-uri | ⚠️ Pattern generic | ⚠️ Title tag |

## 🔔 Notificări

Extensia folosește Chrome Notifications API. Pentru a activa notificările:

1. Chrome va cere permisiunea la prima instalare
2. Poți gestiona notificările în `chrome://settings/content/notifications`

## 🗄️ Baza de Date

SQLite cu următoarele tabele:

- **users**: Utilizatori (identificați prin extension_id)
- **products**: Produse urmărite
- **price_history**: Istoric prețuri

## 📝 License

MIT License - vezi LICENSE pentru detalii.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rugăm să:

1. Fork proiectul
2. Creează un branch (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add AmazingFeature'`)
4. Push (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Support

Pentru probleme sau întrebări:
- Deschide un issue în repository
- Contact: support@pricetracker.example

---

**Creat cu ❤️ pentru economii inteligente!**
