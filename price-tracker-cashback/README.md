# Price Tracker & Cashback Chrome Extension

O extensie Chrome completă pentru urmărirea prețurilor produselor și obținerea de cashback la cumpărături online.

## 🚀 Funcționalități

- **Urmărire Prețuri**: Monitorizează prețurile produselor și primești alerte când acestea scad
- **Cashback**: Afișează oferte cashback disponibile de la Rakuten, TopCashback, Honey și alți provideri
- **Istoric Prețuri**: Vizualizează istoricul prețurilor pentru fiecare produs urmărit
- **Listă Produse**: Gestionează lista ta de produse urmărite
- **Notificări**: Primești notificări când prețul unui produs urmărit scade sub ținta setată
- **Stocare Locală**: Datele sunt salvate în chrome.storage și backend SQLite

## 📁 Structura Proiectului

```
price-tracker-cashback/
├── extension/                    # Extensia Chrome
│   ├── manifest.json            # Manifest V3
│   ├── popup.html               # Interfața popup
│   ├── popup.js                 # Logica popup
│   ├── background.js            # Service worker
│   ├── content.js               # Content script
│   └── icons/                   # Iconițe extensie
│
├── backend/                      # Backend Node.js
│   ├── server.js                # Server Express
│   ├── package.json             # Dependințe
│   ├── .env.example             # Exemplu variabile de mediu
│   ├── config/
│   │   └── database.js          # Configurare SQLite
│   ├── routes/
│   │   └── api.js               # Route API
│   └── services/
│       ├── productService.js    # Serviciu produse
│       └── cashbackService.js   # Serviciu cashback
│
├── data/                         # Baza de date SQLite
│   └── price_tracker.db
│
└── README.md                     # Acest fișier
```

## 🔧 Instalare

### 1. Backend

```bash
cd backend

# Copiază fișierul de environment
cp .env.example .env

# Instalează dependințele
npm install

# Pornește serverul
npm start
# Sau pentru development cu auto-reload:
npm run dev
```

Serverul va rula pe `http://localhost:3001`

### 2. Extensia Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează "Developer mode" (colțul din dreapta sus)
3. Click pe "Load unpacked"
4. Selectează folderul `extension/` din proiect
5. Extensia este acum instalată!

## 📖 Utilizare

### Urmărirea unui Produs

1. Navighează pe o pagină de produs (Amazon, eMAG, etc.)
2. Click pe iconița extensiei în toolbar
3. În tab-ul "Pagina Curentă", vei vedea informațiile despre produs
4. Click pe "🔔 Urmărește Prețul" pentru a adăuga produsul la urmărire
5. Setează un preț țintă (opțional, implicit 10% mai mic decât prețul curent)

### Activarea Cashback

1. Pe pagina unui produs, click pe "💰 Activează Cashback"
2. Extensia va verifica dacă există oferte cashback pentru magazinul respectiv
3. Dacă există, cashback-ul este activat automat
4. Vei primi notificări pentru oferte disponibile

### Vizualizarea Istoricului

1. Click pe iconița extensiei
2. Navighează la tab-ul "Istoric"
3. Vezi evoluția prețurilor pentru toate produsele urmărite

### Gestionarea Produselor Urmărite

1. Tab-ul "Produse Urmărite" afișează toate produsele monitorizate
2. Poți elimina produse din listă cu butonul "🗑️ Elimină"
3. Statisticile arată numărul total de produse și cashback-ul disponibil

## 🔌 API Integration

### Endpoint-uri Disponibile

#### Produse
- `POST /api/products/track` - Adaugă un produs la urmărire
- `GET /api/products/tracked` - Obține toate produsele urmărite
- `GET /api/products/history` - Obține istoricul prețurilor
- `DELETE /api/products/:url` - Elimină un produs
- `GET /api/products/check-prices` - Verifică scăderi de preț

#### Cashback
- `GET /api/cashback/offers?url=` - Obține oferte cashback pentru un URL
- `POST /api/cashback/activate` - Activează cashback pentru un produs
- `GET /api/cashback/user` - Obține cashback-ul utilizatorului
- `POST /api/cashback/update` - Actualizează ofertele cashback

### Exemplu Request

```javascript
// Urmărește un produs
fetch('http://localhost:3001/api/products/track', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Laptop Gaming XYZ',
    url: 'https://example.com/product/123',
    price: 4500,
    currency: 'RON',
    targetPrice: 4000
  })
});
```

## ⚙️ Configurare

### Variabile de Mediu (.env)

```env
PORT=3001
NODE_ENV=development
DATABASE_PATH=./data/price_tracker.db

# API Keys (pentru integrări production)
RAKUTEN_API_KEY=your_key_here
TOPCASHBACK_API_KEY=your_key_here
HONEY_API_KEY=your_key_here
```

## 🛠️ Dezvoltare

### Cerințe
- Node.js 16+
- Chrome Browser 88+

### Task-uri Programate

Backend-ul rulează automat:
- Verificare prețuri: La fiecare oră
- Actualizare oferte cashback: La fiecare 6 ore

### Adăugare Provideri Cashback

Pentru a adăuga noi provideri, editează `backend/services/cashbackService.js`:

```javascript
initializeDefaultOffers() {
  const defaultOffers = [
    // Adaugă noi oferte aici
    { 
      provider: 'NouProvider', 
      store_domain: 'magazin.com', 
      rate: 5.0, 
      description: '5% cashback' 
    }
  ];
  // ...
}
```

## 📝 Note Importante

1. **Detectarea Produselor**: Extensia încearcă să detecteze automat informațiile despre produs folosind selectori comuni. Pentru site-uri specifice, poate fi necesară personalizarea selectorilor în `content.js`.

2. **API-uri Externe**: Integrările cu Rakuten, TopCashback și alte API-uri sunt implementate ca placeholder-e. Pentru funcționalitate completă, trebuie obținute chei API și implementate apelurile corespunzătoare.

3. **Securitate**: În production, asigurați-vă că:
   - Schimbați portul default
   - Configurați corect CORS
   - Nu expuneți cheile API în cod
   - Folosiți HTTPS

## 🐛 Depanare

### Extensia nu detectează produse
- Verificați consolele pentru erori
- Încercați reîncărcarea paginii
- Asigurați-vă că content script este injectat

### Backend-ul nu pornește
- Verificați dacă portul 3001 este liber
- Asigurați-vă că dependințele sunt instalate
- Verificați fișierul .env

### Nu apar notificări
- Verificați permisiunile pentru notificări în Chrome
- Asigurați-vă că service worker-ul rulează

## 📄 Licență

MIT License - liber pentru uz personal și comercial.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Vă rugăm să:
1. Fork repository-ul
2. Creați un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschideți un Pull Request

## 📞 Contact

Pentru întrebări sau suport, deschideți un issue în repository.

---

**Creat cu ❤️ pentru economii inteligente la cumpărături online!**
