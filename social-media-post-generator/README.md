# 📱 Social Media Post Generator

Aplicație web pentru generarea automată de postări pentru social media folosind Inteligența Artificială (OpenAI GPT-4 și DALL-E 3).

## ✨ Funcționalități

- **Generare Conținut AI**: Creează postări personalizate pentru Instagram, Facebook, LinkedIn, X (Twitter) și TikTok
- **Imagini DALL-E**: Generează imagini unice pentru postările tale
- **Hashtag-uri Relevante**: Primești automat hashtag-uri optimizate pentru fiecare platformă
- **Dashboard Complet**: Vizualizează istoricul generărilor și statisticile
- **Multi-Platformă**: Generează conținut adaptat pentru fiecare rețea socială
- **Bază de Date SQLite**: Stochează toate postările generate

## 🛠️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Baza de Date**: SQLite (better-sqlite3)
- **AI**: OpenAI API (GPT-4 și DALL-E 3)

## 📋 Cerințe

- Node.js 16+ 
- npm sau yarn
- Cheie API OpenAI validă

## 🚀 Instalare

### 1. Clonează repository-ul

```bash
cd social-media-post-generator
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env`:

```bash
cp .env.example .env
```

Editează `.env` și adaugă cheia ta API OpenAI:

```env
OPENAI_API_KEY=sk-your-openai-api-key-here
PORT=3000
NODE_ENV=development
DATABASE_PATH=./database.sqlite
SESSION_SECRET=your-secret-key-change-in-production
```

### 4. Pornește aplicația

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Aplicația va fi disponibilă la: `http://localhost:3000`

## 📁 Structura Proiectului

```
social-media-post-generator/
├── app.js                 # Fișier principal Express
├── package.json           # Dependențe și scripturi
├── .env.example          # Exemplu variabile de mediu
├── config/
│   └── config.js         # Configurație aplicație
├── models/
│   └── database.js       # Model bază de date SQLite
├── routes/
│   ├── index.js          # Rute principale
│   └── api.js            # Rute API
├── services/
│   └── openaiService.js  # Serviciu OpenAI
├── views/
│   ├── index.ejs         # Pagina principală
│   ├── generate.ejs      # Formular generare
│   ├── results.ejs       # Rezultate generare
│   ├── dashboard.ejs     # Dashboard
│   ├── history.ejs       # Istoric
│   ├── post-detail.ejs   # Detalii postare
│   └── error.ejs         # Pagină eroare
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── main.js       # JavaScript frontend
└── README.md             # Documentație
```

## 🎯 Utilizare

### Generare Postări

1. Accesează `/api/generate`
2. Completează subiectul postării
3. Selectează platformele dorite
4. Opțional: activează generarea de imagini
5. Apasă "Generează Postări"

### Dashboard

- Vizualizează toate postările generate
- Vezi statistici pe platforme
- Șterge postări nedorite
- Accesează istoricul complet

### Platforme Suportate

| Platformă | Tip Conținut |
|-----------|-------------|
| Instagram | Postări vizuale cu emoji-uri |
| Facebook | Conținut conversational |
| LinkedIn | Postări profesionale |
| X (Twitter) | Mesaje scurte (280 caractere) |
| TikTok | Scripturi pentru video |

## 🔑 Endpoints API

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/` | Pagina principală |
| GET | `/api/generate` | Formular generare |
| POST | `/api/generate` | Generează postări |
| GET | `/api/dashboard` | Dashboard cu statistici |
| GET | `/api/history` | Istoric generări |
| GET | `/api/posts/:id` | Detalii postare |
| DELETE | `/api/posts/:id` | Șterge postare |

## ⚙️ Configurare OpenAI API

### Obținerea cheii API

1. Mergi la [platform.openai.com](https://platform.openai.com)
2. Creează un cont sau autentifică-te
3. Navighează la API Keys
4. Creează o cheie nouă
5. Copiază cheia în fișierul `.env`

### Costuri Estimate

- **GPT-4**: ~$0.03 per 1K tokens (generare text)
- **DALL-E 3**: ~$0.040 per imagine (1024x1024)

Recomandăm monitorizarea utilizării în [dashboard-ul OpenAI](https://platform.openai.com/usage).

## 🎨 Personalizare

### Culori Platforme

Culorile sunt definite în `public/css/style.css`:

```css
.platform-badge.instagram { background: linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); }
.platform-badge.facebook { background: #1877f2; }
.platform-badge.linkedin { background: #0a66c2; }
.platform-badge.x { background: #1a1a1a; }
.platform-badge.tiktok { background: #000000; }
```

### Prompt-uri AI

Poți modifica prompt-urile în `services/openaiService.js` pentru a personaliza stilul conținutului generat.

## 🐛 Depanare

### Eroare: "Invalid API Key"

- Verifică dacă cheia API este corectă în `.env`
- Asigură-te că ai credite suficiente în contul OpenAI
- Restartează serverul după modificarea `.env`

### Eroare: "Database locked"

- Închide orice alt proces care accesează baza de date
- Șterge fișierul `database.sqlite` și repornește

### Imaginile nu se generează

- Verifică dacă ai acces la DALL-E 3 API
- Generarea imaginilor poate dura 10-30 secunde
- Verifică log-urile serverului pentru erori detaliate

## 📝 Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rugăm să:

1. Fork proiectul
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add some AmazingFeature'`)
4. Push pe branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Contact

Pentru întrebări sau suport, te rugăm să deschizi un issue în repository.

---

**Creat cu ❤️ folosind Node.js, Express și OpenAI API**
