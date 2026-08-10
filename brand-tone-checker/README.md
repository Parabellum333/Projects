# Brand Tone Checker

Aplicație web pentru verificarea tonului brandului folosind OpenAI API.

## Funcționalități

- **Stochează tonul brandului**: Definește descrierea, cuvintele cheie și exemplele pentru tonul brandului tău
- **Analizează textul**: Introdu orice text și primești un scor de conformitate cu tonul brandului
- **Scor de conformitate**: Primești un scor de la 0-100% care indică cât de bine se potrivește textul cu tonul brandului
- **Sugestii de îmbunătățire**: Primești recomandări concrete pentru a-ți îmbunătăți textul
- **Dashboard cu istoric**: Urmărește toate analizele efectuate și evoluția conformității

## Cerințe tehnice

- Backend: Node.js + Express
- Frontend: EJS + CSS
- Baza de date: SQLite
- Integrare: OpenAI API

## Instalare

### 1. Clonează repository-ul

```bash
cd brand-tone-checker
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează cu cheia ta OpenAI:

```bash
cp .env.example .env
```

Editează `.env` și adaugă cheia ta API OpenAI:

```
OPENAI_API_KEY=sk-your-actual-api-key-here
PORT=3000
```

### 4. Inițializează baza de date

```bash
npm run init-db
```

### 5. Pornește aplicația

```bash
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## Structura proiectului

```
brand-tone-checker/
├── backend/
│   ├── server.js          # Serverul principal Express
│   ├── database.js        # Conexiunea la baza de date SQLite
│   ├── init-db.js         # Script de inițializare a bazei de date
│   ├── openaiService.js   # Serviciu pentru integrarea OpenAI API
│   └── routes/
│       ├── brandTone.js   # Rute pentru gestionarea tonurilor de brand
│       └── analysis.js    # Rute pentru analiză și istoric
├── frontend/
│   └── views/
│       ├── layout.ejs     # Template-ul principal
│       ├── index.ejs      # Pagina de acasă
│       ├── analyze.ejs    # Pagina de analiză text
│       ├── brand-tone.ejs # Pagina de gestionare ton brand
│       ├── dashboard.ejs  # Dashboard cu istoric
│       └── error.ejs      # Pagina de eroare
├── public/
│   └── css/
│       └── style.css      # Stilurile CSS
├── database/
│   └── brand-tone.db      # Baza de date SQLite (generată automat)
├── package.json
├── .env.example
└── README.md
```

## Utilizare

### 1. Configurează tonul brandului

1. Navighează la `/brand-tone`
2. Completează formularul cu:
   - Numele brandului
   - Descrierea tonului (ex: "prietenos și profesional")
   - Cuvinte cheie (separate prin virgulă)
   - Exemple de text care reflectă tonul dorit
3. Salvează configurația

### 2. Analizează un text

1. Navighează la `/analyze`
2. Selectează tonul de brand din lista dropdown
3. Introdu textul pe care vrei să îl analizezi
4. Apasă "Analizează Text"
5. Vizualizează:
   - Scorul de conformitate (0-100%)
   - Feedback detaliat
   - Sugestii de îmbunătățire

### 3. Consultă dashboard-ul

1. Navighează la `/dashboard`
2. Vizualizează:
   - Total analize efectuate
   - Scorul mediu de conformitate
   - Istoricul complet al analizelor
   - Statistici și trenduri

## API Endpoints

### Brand Tone

- `GET /api/brand-tone` - Obține toate tonurile de brand
- `GET /api/brand-tone/:id` - Obține un ton de brand specific
- `POST /api/brand-tone` - Creează un nou ton de brand
- `PUT /api/brand-tone/:id` - Actualizează un ton de brand
- `DELETE /api/brand-tone/:id` - Șterge un ton de brand

### Analysis

- `POST /api/analysis/analyze` - Analizează un text
- `GET /api/analysis/history` - Obține istoricul analizelor
- `GET /api/analysis/history/:id` - Obține detaliile unei analize
- `DELETE /api/analysis/history/:id` - Șterge o analiză din istoric

## Exemplu de request API

```bash
# Analizează un text
curl -X POST http://localhost:3000/api/analysis/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Bună! Cum te putem ajuta astăzi?",
    "brandToneId": 1
  }'
```

## Tehnologii folosite

- **Node.js** - Runtime environment
- **Express** - Framework web
- **EJS** - Motor de template-uri
- **SQLite** (better-sqlite3) - Bază de date
- **OpenAI API** - Analiză text cu AI
- **CSS3** - Styling responsive

## Licență

MIT

## Contribuție

Contribuțiile sunt binevenite! Te rugăm să creezi un issue sau un pull request.
