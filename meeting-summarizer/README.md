# Meeting Summarizer AI 🎯

O aplicație web Micro-SaaS pentru rezumatul automat al întâlnirilor folosind inteligența artificială.

## Funcționalități Principale

- **Încărcare Audio/Video**: Supportă formate multiple (MP3, MP4, WAV, M4A, WebM, etc.)
- **Transcriere Automată**: Folosind OpenAI Whisper API pentru acuratețe maximă
- **Rezumat în 5 Puncte**: Generat automat cu GPT-4
- **Extracție Sarcini de Acțiune**: Identifică automat task-urile și responsabilitățile
- **Export PDF**: Descarcă rezumatul în format profesional
- **Integrare Notion**: Exportă direct în baza ta de date Notion
- **Sistem de Abonament**: Plan gratuit și premium ($20/lună)

## Structura Proiectului

```
meeting-summarizer/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependințe și configurații
├── .env.example          # Exemplu variabile de mediu
├── models/
│   ├── database.js       # Inițializare SQLite
│   ├── User.js           # Model utilizator
│   ├── Meeting.js        # Model meeting
│   └── ActionItem.js     # Model sarcini
├── routes/
│   ├── auth.js           # Autentificare și înregistrare
│   ├── meetings.js       # Gestionare meeting-uri
│   └── subscription.js   # Abonamente
├── services/
│   ├── openaiService.js  # Integrare OpenAI (Whisper + GPT)
│   └── pdfService.js     # Generare PDF
├── middleware/           # Middleware personalizate
├── views/
│   ├── index.ejs         # Pagina principală
│   ├── login.ejs         # Autentificare
│   ├── register.ejs      # Înregistrare
│   ├── dashboard.ejs     # Dashboard utilizator
│   ├── meeting-detail.ejs # Detalii meeting
│   ├── pricing.ejs       # Prețuri
│   ├── error.ejs         # Pagină eroare
│   └── partials/         # Componente reutilizabile
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── main.js       # JavaScript frontend
└── uploads/              # Fișiere încărcate
```

## Cerințe Tehnice

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Baza de Date**: SQLite (better-sqlite3)
- **AI Integration**: OpenAI API (Whisper pentru transcriere, GPT-4 pentru rezumate)
- **Export**: PDFKit pentru generare PDF

## Instalare

### 1. Clone și instalare dependințe

```bash
cd meeting-summarizer
npm install
```

### 2. Configurare variabile de mediu

Copiază fișierul `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env`:

```env
OPENAI_API_KEY=sk-your-openai-api-key-here
DATABASE_PATH=./database.sqlite
SESSION_SECRET=your-secret-key-change-in-production
PORT=3000
NODE_ENV=development
MAX_FILE_SIZE=50
NOTION_API_KEY=your_notion_api_key_here
NOTION_DATABASE_ID=your_notion_database_id_here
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

## Utilizare

### 1. Înregistrare
- Creează un cont nou accesând `/register`

### 2. Încărcare Meeting
- Accesează dashboard-ul (`/dashboard`)
- Click pe "+ Încarcă Meeting"
- Selectează fișierul audio/video
- Adaugă un titlu (opțional)
- Așteaptă procesarea (transcriere + rezumat)

### 3. Vizualizare Rezumat
- Click pe meeting-ul procesat
- Vezi rezumatul în 5 puncte
- Consultă sarcinile de acțiune extrase

### 4. Export
- **PDF**: Click pe "Export PDF" pentru descărcare
- **Notion**: Click pe "Export Notion" pentru sincronizare

## API OpenAI Utilizat

### Whisper (Transcriere)
- Model: `whisper-1`
- Formate suportate: mp3, mp4, mpeg, mpga, m4a, wav, webm
- Limbă: Română (configurabil)

### GPT-4 (Rezumat)
- Model: `gpt-4-turbo-preview`
- Output: JSON cu summary (5 puncte) și action items

## Sistem de Abonament

### Plan Gratuit
- 3 meeting-uri pe lună
- Transcrieri automate
- Rezumat în 5 puncte

### Plan Premium ($20/lună)
- Meeting-uri nelimitate
- Toate funcționalitățile gratuite
- Sarcini de acțiune extrase automat
- Export PDF
- Export Notion
- Suport prioritar

## Baza de Date SQLite

Tabele principale:
- **users**: Utilizatori și abonamente
- **meetings**: Meeting-uri încărcate și procesate
- **action_items**: Sarcini de acțiune extrase
- **subscriptions**: Istoric abonamente

## Securitate

- Parole hash-uite cu bcryptjs
- Session-based authentication
- CSRF protection (de adăugat pentru production)
- File upload validation (tip și dimensiune)

## Dezvoltare Viitoare

- [ ] Integrare Google Meet API
- [ ] Integrare Zoom API
- [ ] Procesare în timp real (streaming)
- [ ] Suport pentru mai multe limbi
- [ ] Template-uri personalizate pentru rezumate
- [ ] Integrare Stripe pentru plăți reale
- [ ] Email notifications
- [ ] API public pentru dezvoltatori

## License

MIT © 2024 Meeting Summarizer AI

## Contact

Pentru întrebări sau suport, contactează echipa de dezvoltare.

---

**Notă**: Aceasta este o aplicație demo. Pentru utilizare în producție, asigură-te că:
- Implementezi un sistem real de plăți (Stripe, PayPal)
- Adaugi rate limiting și protecție DDoS
- Configurezi HTTPS
- Implementezi backup automat pentru baza de date
- Adaugi logging și monitoring
