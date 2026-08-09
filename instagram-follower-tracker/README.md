# Instagram Follower Tracker

Aplicație web pentru monitorizarea creșterii followerilor pe Instagram, construită cu Node.js, Express, SQLite și Chart.js.

## 🚀 Funcționalități

- **Conectare la Instagram Graph API** - Sincronizează automat numărul de followeri
- **Monitorizare zilnică** - Înregistrează followeri câștigați și pierduți
- **Grafice interactive** - Evoluția în timp cu Chart.js
- **Predicții de creștere** - Algoritm de regresie liniară pentru estimări viitoare
- **Notificări** - Alertă când numărul de followeri scade sub un prag
- **Export date** - CSV și JSON pentru analiză suplimentară
- **Sincronizare automată** - Programată zilnic la ora 9:00 AM

## 📁 Structura Proiectului

```
instagram-follower-tracker/
├── app.js                 # Punctul de intrare al aplicației
├── package.json           # Dependințe și configurație npm
├── .env.example          # Exemplu variabile de mediu
├── models/
│   ├── database.js       # Configurare SQLite
│   └── stats.js          # Model pentru statistici
├── routes/
│   ├── index.js          # Rute principale (dashboard, analytics, settings)
│   └── export.js         # Rute pentru export CSV/JSON
├── services/
│   ├── instagramService.js # Integrare Instagram Graph API
│   └── scheduler.js      # Job-uri cron pentru sincronizare
├── views/
│   ├── dashboard.ejs     # Pagina principală
│   ├── analytics.ejs     # Analytics detaliat
│   ├── notifications.ejs # Lista notificări
│   ├── settings.ejs      # Setări aplicație
│   └── error.ejs         # Pagină de eroare
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── app.js        # JavaScript client-side
└── data/
    └── followers.db      # Baza de date SQLite (generată automat)
```

## 🛠️ Instalare

### 1. Clonează repository-ul

```bash
cd instagram-follower-tracker
```

### 2. Instalează dependințele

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
# Instagram Graph API Configuration
INSTAGRAM_ACCESS_TOKEN=your_access_token_here
INSTAGRAM_BUSINESS_ACCOUNT_ID=your_business_account_id_here

# Application Settings
PORT=3000
SESSION_SECRET=your_secure_random_string

# Notification Settings (Email)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
NOTIFICATION_EMAIL=your_email@gmail.com

# Follower Threshold for Notifications
FOLLOWER_THRESHOLD=1000
```

### 4. Obține token-ul Instagram Graph API

1. Mergi la [Facebook Developers](https://developers.facebook.com/apps)
2. Creează o aplicație nouă sau selecteaz-o pe cea existentă
3. Adaugă produsul "Instagram Graph API"
4. Generează un token de acces cu permisiunile:
   - `instagram_basic`
   - `pages_show_list`
   - `pages_read_engagement`
5. Obține ID-ul contului tău de business Instagram

## 🚀 Pornire aplicație

### Development

```bash
npm run dev
```

### Production

```bash
npm start
```

Accesează aplicația la `http://localhost:3000`

## 📊 Utilizare

### Dashboard

- Vizualizează numărul total de followeri
- Vezi schimbarea zilnică (câștigați/pierduți)
- Grafic cu evoluția în ultimele 30 de zile
- Predicție pentru următoarele 7 zile
- Notificări recente

### Analytics

- Grafice detaliate pentru diferite perioade (7, 14, 30, 90 zile)
- Tabel cu datele zilnice
- Export CSV sau JSON

### Setări

- Configurează pragul pentru notificări
- Activează/dezactivează notificările
- Sincronizare manuală
- Informații despre configurarea API

### Notificări

- Listă completă a tuturor notificărilor
- Marchează ca citite individual sau pe toate
- Alertă când followerii scad sub pragul setat

## 🔄 Sincronizare Automată

Aplicația include job-uri cron programate:

- **Zilnic la 9:00 AM** - Sincronizare date Instagram
- **La fiecare 6 ore** - Verificare prag notificări
- **Duminica la midnight** - Curățare date vechi (>365 zile)

Pentru sincronizare manuală, folosește butonul "🔄 Sincronizează Acum" din dashboard.

## 📥 Export Date

Datele pot fi exportate în:

- **CSV** - Compatibil cu Excel, Google Sheets
- **JSON** - Pentru procesare programatică

Accesează `/export/export?days=30` pentru CSV sau `/export/export-json?days=30` pentru JSON.

## 🔮 Algoritm Predicție

Predicția se bazează pe **regresie liniară simplă**:

1. Colectează datele din ultimele 30 de zile
2. Calculează panta (slope) și interceptarea
3. Proiectează valoarea pentru zilele viitoare
4. Determină trendul (crescător, descrescător, stabil)

Formula: `y = slope * x + intercept`

## 🔔 Notificări

Tipuri de notificări:

- **threshold_alert** - Când followerii scad sub pragul setat
- **sync_success** - Sincronizare completă cu succes
- **sync_error** - Eroare la sincronizare

Notificările sunt stocate în baza de date și afișate în interfață.

## 🗄️ Baza de Date

SQLite cu următoarele tabele:

### daily_stats
- `id` - Primary key
- `date` - Data (unique)
- `followers_count` - Număr total followeri
- `followers_gained` - Followeri câștigați
- `followers_lost` - Followeri pierduți
- `created_at` - Timestamp creare

### notifications
- `id` - Primary key
- `type` - Tip notificare
- `message` - Mesaj notificare
- `is_read` - Status citire
- `created_at` - Timestamp creare

### app_settings
- `key` - Primary key
- `value` - Valoare setare

## 🧰 Tehnologii Folosite

| Tehnologie | Scop |
|------------|------|
| Node.js | Runtime environment |
| Express.js | Web framework |
| EJS | Template engine |
| SQLite | Bază de date |
| better-sqlite3 | Driver SQLite |
| Chart.js | Grafice interactive |
| node-cron | Job-uri programate |
| Axios | HTTP client pentru API |
| csv-writer | Export CSV |

## ⚠️ Limitări

- Necesită cont Instagram Business sau Creator
- Token-ul Instagram expiră (trebuie reînnoit periodic)
- Rate limits din Instagram Graph API (200 calls/hour)
- Predicțiile sunt estimări bazate pe date istorice

## 🔐 Securitate

- Schimbă `SESSION_SECRET` în producție
- Nu comite fișierul `.env` în Git
- Folosește HTTPS în producție
- Stochează token-urile în siguranță

## 📝 License

MIT

## 👨‍💻 Contribuție

1. Fork proiectul
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Suport

Pentru probleme sau întrebări, creează un issue în repository.

---

**Instagram Follower Tracker** © 2024 - Toate drepturile rezervate.
