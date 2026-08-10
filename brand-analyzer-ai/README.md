# Brand Analyzer AI

Aplicație web care analizează brandul și generează planuri AI folosind OpenAI API.

## 🎯 Funcționalități

- **Input multiplu**: URL site, link-uri social media, fișiere uploadate
- **Extracție automată**: Scraping website și social media pentru materialele brandului
- **Analiză AI**: Identifică tonul, stilul și subiectele principale ale brandului
- **Recomandări LLM**: Sugerează ce modele AI să folosești pentru diferite task-uri
- **Prompt-uri generate**: Exemple concrete de prompt-uri pentru diverse scenarii
- **Plan de producție**: Strategie detaliată pe termen scurt, mediu și lung

## 🛠️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS custom
- **Baza de date**: SQLite
- **AI**: OpenAI API (GPT-4o-mini)
- **Web Scraping**: Axios + Cheerio
- **Upload fișiere**: Multer

## 📁 Structura Proiectului

```
brand-analyzer-ai/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependințe și scripturi
├── .env.example           # Exemplu variabile de mediu
├── README.md              # Documentație
├── models/
│   ├── database.js        # Configurare SQLite
│   ├── Brand.js           # Model Brand
│   └── Analysis.js        # Model Analiză
├── routes/
│   └── index.js           # Rute aplicație
├── services/
│   ├── webScraper.js      # Serviciu scraping web
│   └── openaiService.js   # Serviciu OpenAI API
├── views/
│   ├── layouts/
│   │   └── main.ejs       # Layout principal
│   ├── index.ejs          # Dashboard
│   ├── brand-form.ejs     # Formular adăugare brand
│   ├── analysis.ejs       # Pagină analiză AI
│   ├── brand-detail.ejs   # Detalii brand
│   └── error.ejs          # Pagină eroare
├── public/
│   ├── css/
│   │   └── style.css      # Stiluri CSS
│   └── js/
│       └── app.js         # JavaScript frontend
├── uploads/               # Fișiere uploadate
└── data/                  # Baza de date SQLite
```

## 🚀 Instalare

### 1. Clone și instalare dependințe

```bash
cd brand-analyzer-ai
npm install
```

### 2. Configurare variabile de mediu

Copiază fișierul `.env.example` în `.env` și completează cu cheia ta OpenAI:

```bash
cp .env.example .env
```

Editează `.env`:
```env
OPENAI_API_KEY=sk-your-actual-openai-api-key
PORT=3000
NODE_ENV=development
```

### 3. Pornire aplicație

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Aplicația va rula pe `http://localhost:3000`

## 📖 Utilizare

### 1. Adaugă un Brand Nou

1. Click pe "Adaugă Brand" din navbar
2. Completează formularul:
   - **Nume Brand**: Numele brandului de analizat
   - **URL Website**: Link către website-ul brandului (opțional)
   - **Link-uri Social Media**: Link-uri către profilele sociale (câte unul pe rând)
   - **Fișiere**: Upload documente cu informații despre brand (TXT, PDF, DOC, etc.)

### 2. Analiză AI

După crearea brandului, vei fi redirecționat către pagina de analiză:

1. Click pe "Generează Analiză AI"
2. Așteaptă câteva secunde pentru procesare
3. Vizualizează rezultatele:
   - **Tonul și Stilul** brandului
   - **Subiecte Principale** și Valori
   - **Recomandări LLM** pentru diferite use-case-uri
   - **Prompt-uri** recomandate pentru diverse scenarii
   - **Plan de Producție** detaliat

### 3. Gestionează Brandurile

Din dashboard poți:
- Vezi toate brandurile analizate
- Accesează analiza completă
- Vezi detaliile brandului
- Șterge branduri existente

## 🔑 Funcționalități Cheie

### Web Scraping
- Extrage automat conținut de pe website-ul brandului
- Încearcă să extragă informații de pe profilurile social media
- Procesează fișierele uploadate (text, PDF, etc.)

### Analiză AI cu OpenAI
Folosește GPT-4o-mini pentru:
1. **Analiza Tonului**: Identifică tonul, stilul, valorile brandului
2. **Recomandări LLM**: Sugerează modele AI pentru:
   - Social Media
   - Customer Support
   - Blog Content
   - Sentiment Analysis
   - Traduceri
3. **Generare Prompt-uri**: Creează prompt-uri specifice pentru:
   - Postări social media
   - Răspunsuri email
   - Articole blog
   - Descrieri produse
   - Scripturi video
4. **Plan de Producție**: Strategie completă cu:
   - Obiective pe termen scurt (1 lună)
   - Obiective pe termen mediu (3 luni)
   - Obiective pe termen lung (6 luni)
   - Resurse necesare
   - KPI-uri de măsurat
   - Workflow recomandat

## 💾 Baza de Date

Aplicația folosește SQLite cu 3 tabele principale:

- **brands**: Informații despre branduri
- **analyses**: Rezultatele analizelor AI
- **files**: Fișiere uploadate

Baza de date este creată automat la prima rulare în folderul `data/`.

## ⚙️ API Endpoints

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/` | Dashboard principal |
| GET | `/new` | Formular adăugare brand |
| POST | `/brands` | Creare brand nou |
| GET | `/brands/:id` | Detalii brand |
| DELETE | `/brands/:id` | Ștergere brand |
| GET | `/analyze/:id` | Pagină analiză AI |
| POST | `/api/analyze/:id` | API generare analiză |

## 🔒 Securitate

- Limitare dimensiune fișiere uploadate (10MB)
- Filtrare tipuri fișiere permise
- Validare input utilizator
- Protejare împotriva injection attacks (SQLite prepared statements)

## 🧪 Testing

Pentru a testa aplicația:

1. Asigură-te că ai o cheie OpenAI validă
2. Adaugă un brand de test
3. Include un URL valid (ex: https://example.com)
4. Upload un fișier text cu informații despre brand
5. Generează analiza AI

## 🐛 Troubleshooting

### Eroare "Nu s-a putut parsea răspunsul"
- Verifică dacă cheia OpenAI este corectă
- Asigură-te că ai credit suficient în contul OpenAI

### Eroare la scraping website
- Unele website-uri au protecții anti-scraping
- Încearcă să adaugi manual conținutul în fișiere uploadate

### Baza de date nu se creează
- Verifică permisiunile folderului `data/`
- Șterge fișierul `brand_analyzer.db` și repornește aplicația

## 📝 License

MIT License

## 👨‍💻 Autor

Brand Analyzer AI - Generat pentru analiză brand și strategie AI

---

**Notă**: Această aplicație necesită un cont OpenAI cu API key valid. Costurile vor fi calculate în funcție de utilizarea API-ului.
