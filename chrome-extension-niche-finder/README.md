# Chrome Extension Niche Finder

O extensie Chrome care ajută dezvoltatorii să găsească nișe profitabile prin analiza extensiilor din Chrome Web Store.

## 🎯 Funcționalități

- **Scanare Chrome Web Store**: Identifică extensii cu peste 1.000 de utilizatori care nu au mai fost actualizate de peste 2 ani
- **Estimări de venit**: Calculează veniturile estimate pentru fiecare extensie
- **Backend centralizat**: Salvează datele într-o bază de date SQLite
- **Dashboard interactiv**: Afișează top extensii expirate și statistici
- **Export CSV**: Permite descărcarea datelor în format CSV
- **Web scraping**: Utilizează Puppeteer și Axios pentru colectarea datelor

## 📁 Structura Proiectului

```
chrome-extension-niche-finder/
├── extension/                    # Extensia Chrome
│   ├── manifest.json            # Configurația extensiei (Manifest V3)
│   ├── background.js            # Service worker pentru scanare
│   ├── popup.html               # Interfața dashboard
│   ├── popup.js                 # Logica interfeței
│   └── icons/                   # Iconițe pentru extensie
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
│
└── backend/                      # Serverul Backend
    ├── server.js                # Server Express
    ├── database.js              # Serviciu SQLite
    ├── scraper.js               # Web scraper (Puppeteer/Axios)
    ├── package.json             # Dependențe Node.js
    └── .env.example             # Exemplu variabile de mediu
```

## 🚀 Instalare

### 1. Clonare și instalare dependențe

```bash
cd chrome-extension-niche-finder

# Instalare dependencies backend
cd backend
npm install

# Copiere fișier .env
cp .env.example .env
```

### 2. Configurare Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `extension/`
5. Extensia va apărea în lista de extensii

### 3. Pornire Backend

```bash
cd backend
npm start
```

Serverul va porni pe `http://localhost:3000`

## 📖 Utilizare

### Din Extensia Chrome

1. Click pe iconița extensiei în toolbar
2. Apasă **🔍 Scanează Chrome Web Store** pentru a începe scanarea
3. Vizualizează rezultatele în dashboard
4. Folosește **🔄 Reîmprospătează** pentru a actualiza datele
5. Apasă **📥 Export CSV** pentru a descărca datele

### API Endpoints

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/api/dashboard` | Obține datele pentru dashboard |
| POST | `/api/extensions` | Salvează extensii în baza de date |
| GET | `/api/extensions/expired` | Obține extensiile expirate |
| GET | `/api/extensions/top` | Obține top extensii după venit |
| GET | `/api/stats` | Obține statistici generale |
| POST | `/api/scan` | Inițiază o scanare nouă |
| GET | `/api/scans` | Obține istoricul scanărilor |
| GET | `/api/export/csv` | Exportă datele în CSV |

## ⚙️ Configurare

### Variabile de Mediu (backend/.env)

```env
PORT=3000                          # Portul serverului
DB_PATH=./database.sqlite          # Calea către baza de date
NODE_ENV=development               # Mediul de execuție

# Setări scraping
SCRAPE_INTERVAL_HOURS=24           # Interval între scanări automate
MAX_CONCURRENT_REQUESTS=5          # Request-uri simultane
REQUEST_DELAY_MS=1000              # Delay între request-uri (ms)

# Estimare venituri
REVENUE_PER_USER=0.05              # Venit estimat per utilizator ($)
MIN_USERS_THRESHOLD=1000           # Număr minim de utilizatori
INACTIVE_MONTHS_THRESHOLD=24       # Luni de inactivitate pentru "expirat"
```

## 🔧 Tehnologii Folosite

### Extensie Chrome
- **Manifest V3** - Cea mai recentă versiune de manifest
- **Service Workers** - Pentru procesare în background
- **Chrome Storage API** - Stocare locală
- **Fetch API** - Comunicare cu backend

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **SQLite (better-sqlite3)** - Bază de date
- **Puppeteer** - Browser automation pentru scraping
- **Axios** - HTTP client
- **node-cron** - Programare task-uri recurente

## 📊 Algoritm de Estimare Venit

Venitul estimat se calculează folosind formula:

```
estimatedRevenue = users × revenuePerUser
```

Unde:
- `users` = numărul de utilizatori ai extensiei
- `revenuePerUser` = 0.05$ (configurabil din .env)

Aceasta presupune că aproximativ 5% dintre utilizatori generează venit prin donații, achiziții premium sau reclame.

## ⚠️ Limitări și Considerații

1. **Chrome Web Store API**: Google nu oferă un API oficial public. Scraping-ul poate fi limitat de rate limiting sau schimbări în structura HTML.

2. **Rate Limiting**: Pentru a evita blocarea, request-urile sunt limitate la 5 simultane cu delay de 1 secundă.

3. **Date Mock**: Implementarea include date mock pentru demonstrație. Pentru producție, este necesară integrarea cu un scraper real.

4. **Actualizare Date**: Chrome Web Store își schimbă frecvent structura HTML. Poate fi necesară actualizarea parser-elor.

## 🛠️ Dezvoltare

### Mod Development Backend

```bash
cd backend
npm run dev  # Rulează cu nodemon pentru auto-reload
```

### Debug Extensie

1. Accesează `chrome://extensions/`
2. Găsește extensia și click pe **Inspect views: background page**
3. Console DevTools se va deschide pentru debug

## 📝 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/nume-feature`)
3. Commit modificările (`git commit -m 'Adaugă feature'`)
4. Push pe branch (`git push origin feature/nume-feature`)
5. Deschide un Pull Request

## 📞 Suport

Pentru întrebări sau probleme, deschide un issue în repository.

---

**Notă**: Acest proiect este creat în scop educațional. Respectați termenii și condițiile Chrome Web Store atunci când utilizați scraping-ul.
