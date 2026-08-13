# Keyword Tracker - Micro-SaaS pentru Monitorizare SEO

O aplicație web completă pentru monitorizarea pozițiilor keyword-urilor în Google, destinată afacerilor locale.

## 🚀 Funcționalități

- **Monitorizare Keyword-uri**: Urmărește până la 10 cuvinte cheie în Google
- **Actualizare Zilnică**: Verificare automată a pozițiilor în fiecare zi
- **Dashboard Interactiv**: Vizualizează toate pozițiile într-un singur loc
- **Grafice cu Chart.js**: Evoluția pozițiilor în timp
- **Recomandări AI**: Sfaturi personalizate generate de OpenAI
- **Sistem de Abonament**: $15/lună cu gestionare completă
- **Autentificare Secure**: Înregistrare și login cu parole criptate

## 📁 Structura Proiectului

```
keyword-tracker/
├── app.js                 # Fișierul principal al aplicației
├── package.json           # Dependențe și scripturi
├── .env.example          # Exemplu variabile de mediu
├── models/
│   ├── database.js       # Configurare SQLite
│   ├── User.js           # Model utilizator
│   ├── Keyword.js        # Model cuvinte cheie
│   └── Ranking.js        # Model poziții
├── routes/
│   ├── index.js          # Ruta principală
│   ├── auth.js           # Înregistrare
│   ├── login.js          # Autentificare
│   ├── dashboard.js      # Dashboard utilizator
│   └── pricing.js        # Prețuri și abonamente
├── services/
│   ├── googleSearch.js   # Integrare Google Search API
│   ├── openai.js         # Integrare OpenAI API
│   ├── rankTracker.js    # Logică tracking poziții
│   └── recommendation.js # Generare recomandări
├── middleware/
│   └── auth.js           # Middleware autentificare
├── views/
│   ├── layouts/
│   │   └── main.ejs      # Layout principal
│   ├── index.ejs         # Pagina principală
│   ├── register.ejs      # Înregistrare
│   ├── login.ejs         # Login
│   ├── dashboard.ejs     # Dashboard
│   ├── keyword-detail.ejs # Detalii keyword
│   └── pricing.ejs       # Prețuri
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── main.js       # JavaScript frontend
└── README.md             # Documentație
```

## 🛠️ Instalare

### Cerințe
- Node.js 16+ 
- npm sau yarn

### Pași de instalare

1. **Clonează repository-ul** (sau copiază fișierele în directorul tău)

2. **Instalează dependențele**
```bash
cd keyword-tracker
npm install
```

3. **Configurează variabilele de mediu**
```bash
cp .env.example .env
```

Editează `.env` cu valorile tale:
```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=your-session-secret-key-here

# Google Search API (Custom Search JSON API)
GOOGLE_API_KEY=your-google-api-key
GOOGLE_CX=your-custom-search-engine-id

# OpenAI API
OPENAI_API_KEY=your-openai-api-key

# Database
DATABASE_PATH=./database.sqlite
```

4. **Pornește aplicația**
```bash
# Development
npm run dev

# Production
npm start
```

5. **Accesează aplicația**
Deschide browser-ul la `http://localhost:3000`

## 🔑 Obținerea API Keys

### Google Custom Search API

1. Mergi la [Google Cloud Console](https://console.cloud.google.com/)
2. Creează un proiect nou
3. Activează "Custom Search API"
4. Creează credentials (API Key)
5. Creează un Custom Search Engine la [cse.google.com](https://cse.google.com/cse/)
6. Copiază CX ID-ul în `.env`

### OpenAI API

1. Mergi la [OpenAI Platform](https://platform.openai.com/)
2. Creează un cont
3. Generează un API Key
4. Adaugă-l în `.env`

## 📊 Utilizare

### Pentru Utilizatori

1. **Înregistrează-te** creează un cont nou
2. **Adaugă keyword-uri** introdu 5-10 cuvinte cheie relevante
3. **Verifică pozițiile** apasă pe "Verifică Toate Pozițiile"
4. **Vezi evoluția** accesează graficul pentru fiecare keyword
5. **Citește recomandările** primești sfaturi AI pentru îmbunătățire

### Pentru Dezvoltatori

#### Adăugarea de noi funcționalități

```javascript
// Exemplu: Export CSV
router.get('/export', auth, (req, res) => {
  const keywords = Keyword.getWithRankings(req.session.userId);
  // Logică export...
});
```

#### Personalizare stiluri

Editează `public/css/style.css` pentru a modifica aspectul.

## 💳 Sistem de Abonament

Aplicația include un sistem simplu de abonament:

- **Plan Unic**: $15/lună
- **Funcționalități incluse**:
  - Maxim 10 keyword-uri
  - Actualizare zilnică automată
  - Dashboard complet
  - Recomandări AI
  - Istoric 30 de zile

> Notă: În versiunea curentă, plățile sunt simulate. Pentru producție, integrează Stripe sau alt procesator de plăți.

## 🤖 Automatizări

Aplicația include un cron job care rulează zilnic la ora 9:00 AM pentru a verifica automat toate keyword-urile.

```javascript
// În app.js
cron.schedule('0 9 * * *', async () => {
  // Verifică toate keyword-urile
});
```

## 🧪 Testare

Pentru testare fără API keys reale, aplicația folosește date mock în modul development:

```javascript
// services/googleSearch.js
if (process.env.NODE_ENV === 'development') {
  return this.getMockData(keyword);
}
```

## 📝 Tehnologii Folosite

| Componentă | Tehnologie |
|------------|-----------|
| Backend | Node.js + Express |
| Frontend | EJS + CSS + Chart.js |
| Bază de date | SQLite (better-sqlite3) |
| Autentificare | bcryptjs + express-session |
| Google Search | Google Custom Search API |
| AI Recommendations | OpenAI GPT-3.5 |
| Cron Jobs | node-cron |

## 🔒 Securitate

- Parole criptate cu bcrypt
- Session-based authentication
- CSRF protection prin session
- Input validation
- SQL injection prevention (prepared statements)

## 🚀 Deploy

### Opțiuni de deploy:

1. **Heroku**
```bash
heroku create keyword-tracker
git push heroku main
heroku config:set SESSION_SECRET=xxx
heroku config:set GOOGLE_API_KEY=xxx
```

2. **DigitalOcean App Platform**
3. **Railway**
4. **Render**

Asigură-te că setezi variabilele de mediu în platforma aleasă.

## 📄 License

MIT License - liber pentru uz personal și comercial.

## 👨‍💻 Support

Pentru suport și întrebări, contactează dezvoltatorul.

---

**Keyword Tracker** © 2024 - Construit pentru afaceri locale din România
