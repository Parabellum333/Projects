# AI Detector & Humanizer

Aplicație web pentru detectarea și umanizarea textului generat de inteligența artificială.

## Funcționalități

- **Detectare AI pe bază de reguli**: Analizează textul pentru clicșee specifice AI și repetiții
- **Scor AI-Slop (0-100%)**: Indică probabilitatea ca textul să fie generat de AI
- **Umanizare text**: Transformă textul AI într-o versiune mai naturală folosind OpenAI API
- **Dashboard cu istoric**: Vizualizează toate analizele efectuate
- **Bază de date SQLite**: Stochează local toate analizele

## Structura Proiectului

```
ai-detector-humanizer/
├── app.js                 # Fișier principal Express
├── package.json           # Dependențe Node.js
├── .env.example           # Exemplu variabile de mediu
├── routes/
│   ├── index.js          # Rute pagini web
│   └── api.js            # Rute API REST
├── views/
│   ├── index.ejs         # Pagina principală (detector)
│   └── dashboard.ejs     # Dashboard cu istoric
├── public/
│   └── css/
│       └── style.css     # Stiluri CSS
├── utils/
│   ├── detector.js       # Logică detecție AI
│   └── humanizer.js      # Logică umanizare OpenAI
└── database/
    └── init.js           # Inițializare SQLite
```

## Instalare

1. Clonează repository-ul sau copiază fișierele într-un director nou

2. Instalează dependențele:
```bash
npm install
```

3. Configurează variabilele de mediu:
```bash
cp .env.example .env
```

4. Editează `.env` și adaugă cheia ta OpenAI:
```
OPENAI_API_KEY=sk-your-actual-api-key-here
PORT=3000
```

## Utilizare

### Pornire server

```bash
npm start
```

Sau pentru development cu auto-reload:
```bash
npm run dev
```

### Accesare aplicație

Deschide browser-ul la: `http://localhost:3000`

### Endpoint-uri API

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| POST | `/api/analyze` | Analizează text și returnează scor AI |
| POST | `/api/humanize` | Umanizează text folosind OpenAI |
| POST | `/api/analyze-and-humanize` | Analizează și umanizează într-o singură cerere |
| GET | `/api/history` | Returnează istoricul analizelor |
| GET | `/api/analysis/:id` | Returnează o analiză specifică |

#### Exemplu cerere API

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"text": "În concluzie, este important de menționat că..."}'
```

Răspuns:
```json
{
  "id": 1,
  "score": 45,
  "details": {
    "clicheScore": 20,
    "repetitionScore": 10,
    "additionalScore": 15
  },
  "cliches": ["în concluzie", "este important de menționat"],
  "repetitions": []
}
```

## Cum Funcționează Detecția

Algoritmul de detecție analizează:

1. **Clicșee AI**: Expresii frecvent folosite de modelele AI
   - "în concluzie", "este important de menționat"
   - "delve", "landscape", "crucial", "pivotal"
   - "ever-evolving", "game-changer", etc.

2. **Repetiții**: Cuvinte sau fraze repetate

3. **Structura propozițiilor**: 
   - Varianță mică în lungimea propozițiilor
   - Lipsa pronumelor personale

4. **Calcul scor**:
   - Fiecare cliche: +5 puncte (max 40)
   - Fiecare repetiție: +8 puncte (max 30)
   - Factori suplimentari: până la 30 puncte

## Tehnologii Folosite

- **Backend**: Node.js + Express
- **Frontend**: EJS templates + CSS custom
- **Bază de date**: SQLite (better-sqlite3)
- **AI**: OpenAI API (GPT-3.5-turbo)

## Note Importante

- Aplicația necesită o cheie validă OpenAI API pentru funcționalitatea de umanizare
- Detecția AI este pe bază de reguli și nu oferă o precizie de 100%
- Toate datele sunt stocate local în baza de date SQLite

## License

MIT
