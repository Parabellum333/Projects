# TikTok Analytics

O aplicație web completă pentru analiza followerilor și performanței contului de TikTok.

## 🎯 Funcționalități

- **Conectare la TikTok API** - OAuth 2.0 pentru autentificare securizată
- **Dashboard interactiv** cu:
  - 📈 Grafice de creștere a followerilor (zilnic/săptămânal)
  - 👥 Demografie: vârstă, gen, țară
  - 🎬 Top conținut (cele mai bune postări după vizualizări)
  - 💫 Rate de engagement calculate automat
- **Export rapoarte în PDF** - rapoarte profesionale gata de partajat
- **Comparație cu competitori** - track-uiește și compară performanța
- **Recomandări pentru creștere** - sfaturi personalizate bazate pe date

## 🛠️ Tehnologii Utilizate

- **Backend:** Node.js + Express
- **Frontend:** EJS + CSS (responsive design)
- **Grafice:** Chart.js
- **Baza de date:** SQLite
- **PDF Generation:** PDFKit
- **API Integration:** TikTok API v2

## 📁 Structura Proiectului

```
tiktok-analytics/
├── app.js                 # Punctul de intrare al aplicației
├── package.json           # Dependințe și configurație npm
├── .env.example          # Exemplu variabile de mediu
├── models/
│   ├── database.js       # Configurare SQLite
│   ├── User.js           # Model utilizator
│   ├── FollowerStat.js   # Model statistici followeri
│   ├── Video.js          # Model videoclipuri
│   ├── Demographic.js    # Model demografie
│   └── Competitor.js     # Model competitori
├── routes/
│   ├── auth.js           # Rute autentificare OAuth
│   ├── dashboard.js      # Rute dashboard
│   └── api.js            # API endpoints
├── views/
│   ├── index.ejs         # Pagina principală (landing)
│   ├── dashboard.ejs     # Dashboard analytics
│   ├── competitors.ejs   # Gestionare competitori
│   ├── comparison.ejs    # Comparație performanță
│   ├── error.ejs         # Pagină eroare
│   └── partials/
│       └── header.ejs    # Header navigație
├── utils/
│   ├── tiktokApi.js      # Client TikTok API
│   └── pdfGenerator.js   # Generare rapoarte PDF
└── public/
    └── css/
        └── style.css     # Stiluri CSS
```

## 🚀 Instalare

### 1. Clone și instalare dependințe

```bash
cd tiktok-analytics
npm install
```

### 2. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env` și completați cu datele voastre:

```bash
cp .env.example .env
```

Editați `.env`:

```env
TIKTOK_CLIENT_KEY=your_client_key_here
TIKTOK_CLIENT_SECRET=your_client_secret_here
TIKTOK_REDIRECT_URI=http://localhost:3000/auth/tiktok/callback
DATABASE_PATH=./database.sqlite
PORT=3000
NODE_ENV=development
SESSION_SECRET=your_session_secret_change_this_in_production
```

### 3. Obținere credențiale TikTok API

Pentru a utiliza TikTok API:

1. Mergeți la [TikTok for Developers](https://developers.tiktok.com/)
2. Creați un cont de developer
3. Înregistrați o aplicație nouă
4. Obțineți `Client Key` și `Client Secret`
5. Configurați URI-ul de redirect în dashboard-ul TikTok

**Notă:** Aplicația include date mock pentru demonstrație dacă nu sunt furnizate credențiale valide.

### 4. Pornire aplicație

```bash
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 📊 Utilizare

### Prima conectare

1. Accesați `http://localhost:3000`
2. Click pe "Connect with TikTok"
3. Autorizați aplicația în contul vostru TikTok
4. Veți fi redirecționat către dashboard

### Dashboard

- **Vizualizare statistici**: Followers, Following, Total Likes, Videos, Engagement Rate
- **Grafic evoluție**: Urmăriți creșterea followerilor în ultimele 30 de zile
- **Demografie**: Distribuție pe vârste, gen și țări
- **Top videos**: Cele mai performante videoclipuri
- **Refresh data**: Buton pentru actualizarea datelor din TikTok
- **Export PDF**: Descărcați un raport detaliat

### Competitori

1. Accesați secțiunea "Competitors"
2. Adăugați username-uri TikTok de track-uit
3. Vizualizați comparația detaliată
4. Exportați raport PDF de comparație

## 🔌 API Endpoints

### Authentication
- `GET /auth/tiktok` - Inițiere flux OAuth
- `GET /auth/tiktok/callback` - Callback OAuth
- `GET /auth/logout` - Deconectare

### Dashboard
- `GET /dashboard` - Pagină dashboard
- `POST /dashboard/refresh` - Actualizare date TikTok
- `GET /dashboard/export-pdf` - Export raport PDF

### Competitors
- `GET /competitors` - Listă competitori
- `POST /competitors/add` - Adăugare competitor
- `DELETE /competitors/:id` - Ștergere competitor
- `GET /competitors/compare` - Comparație performanță
- `GET /competitors/export-pdf` - Export comparație PDF

### API (JSON)
- `GET /api/stats/followers` - Statistici followeri
- `GET /api/videos/top` - Top videoclipuri
- `GET /api/demographics` - Date demografice
- `GET /api/engagement` - Metrici engagement

## 📝 Note Importante

### Limitări TikTok API

- Unele endpoint-uri necesită aprobare suplimentară de la TikTok
- Datele demografice detaliate pot fi limitate în API-ul public
- Aplicația include date mock pentru demonstrație

### Securitate

- Schimbați `SESSION_SECRET` în producție
- Utilizați HTTPS în producție
- Nu commit-uiți niciodată fișierul `.env`

### Performanță

- SQLite este potrivit pentru dezvoltare și utilizare mică/medie
- Pentru producție cu trafic mare, considerați PostgreSQL sau MySQL

## 🤝 Contribuție

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📄 License

Distribuit sub licența ISC.

## 📞 Support

Pentru probleme sau întrebări, deschideți un issue în repository.

---

**Creat cu ❤️ pentru creatorii de conținut TikTok**
