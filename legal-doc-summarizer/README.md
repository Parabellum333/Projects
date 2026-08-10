# Legal Doc Summarizer

O aplicație web modernă care folosește inteligența artificială pentru a analiza documente juridice complexe și a genera rezumate ușor de înțeles în limba română.

## 🚀 Funcționalități

- **📄 Încărcare PDF**: Upload de contracte și documente juridice în format PDF
- **🤖 Procesare AI**: OpenAI GPT-4 analizează conținutul documentelor
- **✨ Rezumat în Limbaj Simplu**: Explicații clare ale termenilor juridici complecși
- **🔍 Identificare Clauze Importante**:
  - 💰 Preț și valoare
  - 📅 Termene și durate
  - ⚠️ Riscuri și obligații
  - 🔴 Penalități și sancțiuni
  - 🚪 Clauze de reziliere
- **📊 Dashboard cu Istoric**: Toate documentele procesate sunt salvate și pot fi accesate oricând
- **⚡ Procesare Asyncronă**: Documentele sunt procesate în background fără a bloca interfața

## 🛠️ Tehnologii Folosite

| Tehnologie | Rol |
|------------|-----|
| **Node.js** | Runtime environment |
| **Express.js** | Web framework |
| **EJS** | Template engine |
| **PDF.js** | Extracție text din PDF |
| **OpenAI API** | Generare rezumate și analiză |
| **SQLite** | Baza de date |
| **Multer** | Upload fișiere |

## 📁 Structura Proiectului

```
legal-doc-summarizer/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependențe și scripturi
├── .env.example          # Exemplu configurare variabile de mediu
├── README.md             # Documentație
│
├── database/
│   └── init.js           # Inițializare bază de date SQLite
│
├── models/
│   └── Document.js       # Modelul Document pentru baza de date
│
├── routes/
│   ├── index.js          # Rute principale (home, about)
│   └── documents.js      # Rute pentru documente (upload, dashboard, view)
│
├── services/
│   ├── PDFService.js     # Serviciu pentru procesare PDF cu PDF.js
│   └── AIService.js      # Serviciu pentru integrare OpenAI API
│
├── views/
│   ├── layout.ejs        # Layout principal
│   ├── pages/
│   │   ├── home.ejs      # Pagina principală
│   │   ├── about.ejs     # Pagina despre
│   │   ├── dashboard.ejs # Dashboard cu istoric documente
│   │   ├── upload.ejs    # Pagină upload PDF
│   │   └── document.ejs  # Vizualizare document procesat
│   └── partials/
│       ├── header.ejs    # Header navigare
│       └── footer.ejs    # Footer
│
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── main.js       # JavaScript frontend
│
└── uploads/              # Fișiere PDF încărcate (temporar)
```

## ⚙️ Instalare

### 1. Clonare și instalare dependențe

```bash
cd legal-doc-summarizer
npm install
```

### 2. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env` și completați valorile:

```bash
cp .env.example .env
```

Editați `.env` cu valorile dumneavoastră:

```env
# OpenAI API Configuration
OPENAI_API_KEY=sk-your-openai-api-key-here

# Server Configuration
PORT=3000
NODE_ENV=development

# Session Secret
SESSION_SECRET=your-secret-key-change-in-production

# Database Path
DATABASE_PATH=./database/legal_docs.db

# Upload Settings
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads
```

### 3. Obținere API Key OpenAI

1. Mergeți la [platform.openai.com](https://platform.openai.com)
2. Creați un cont sau autentificați-vă
3. Accesați [API Keys](https://platform.openai.com/api-keys)
4. Generați un nou API key
5. Copiați key-ul în fișierul `.env`

## 🚀 Pornire Aplicație

### Development mode (cu auto-reload)

```bash
npm run dev
```

### Production mode

```bash
npm start
```

Aplicația va fi disponibilă la: **http://localhost:3000**

## 📖 Utilizare

### 1. Încărcare Document

1. Accesați `/documents/upload` sau faceți click pe "Încarcă Document"
2. Trageți fișierul PDF sau selectați-l din calculator
3. Faceți click pe "Încarcă și Procesează"

### 2. Vizualizare Rezumat

După procesare (poate dura câteva minute), veți fi redirecționat către pagina documentului unde veți vedea:

- **Rezumat în limbaj simplu** - Explicație clară a scopului documentului
- **Clauze importante** - Informații structurate despre:
  - Preț/Valoare
  - Termene și durate
  - Riscuri și obligații
  - Penalități și sancțiuni
  - Clauze de reziliere
  - Alte clauze critice

### 3. Dashboard Istoric

Accesați `/documents` pentru a vedea toate documentele procesate:
- Status procesare (Complet, În procesare, Eșuat)
- Data încărcării
- Opțiuni de vizualizare și ștergere

## 🔌 API Routes

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/` | Pagina principală |
| GET | `/about` | Pagina despre |
| GET | `/documents` | Dashboard cu lista documentelor |
| GET | `/documents/upload` | Pagină upload PDF |
| POST | `/documents/upload` | Procesare upload PDF |
| GET | `/documents/:id` | Vizualizare document detaliat |
| DELETE | `/documents/:id` | Ștergere document |
| GET | `/documents/:id/status` | API: Verificare status procesare |

## 🗄️ Baza de Date

Aplicația folosește SQLite cu două tabele principale:

### `documents`
- `id` - UUID unic
- `filename` - Nume fișier stocat
- `original_name` - Nume original fișier
- `file_size` - Dimensiune în bytes
- `upload_date` - Data încărcării
- `status` - Status procesare (pending, processing, completed, failed)
- `summary` - Rezumat complet JSON
- `key_clauses` - Clauze importante JSON
- `simple_language_summary` - Rezumat în limbaj simplu

### `processing_log`
- `id` - ID autoincrement
- `document_id` - Referință către document
- `action` - Tip acțiune
- `details` - Detalii acțiune
- `created_at` - Timestamp

## ⚠️ Limitări și Avertismente

> **Important**: Această aplicație nu oferă consultanță juridică profesională. Rezumatele generate de AI sunt destinate doar pentru informare și nu înlocuiesc sfatul unui avocat calificat.

Pentru decizii importante sau interpretări legale oficiale, consultați întotdeauna un profesionist în domeniu.

## 🔒 Confidențialitate

- Documentele încărcate sunt procesate local
- Conținutul este trimis către OpenAI API doar pentru generarea rezumatului
- Fișierele sunt stocate temporar în folderul `uploads/`
- Puteți șterge oricând documentele din dashboard

## 🧪 Testare

Pentru a testa aplicația:

1. Încărcați un PDF de test (contract, termeni și condiții, etc.)
2. Așteptați procesarea (verificați jurnalul de procesare)
3. Verificați rezumatul generat și clauzele identificate
4. Testați funcționalitățile de ștergere și navigare

## 🤝 Contribuție

Contribuțiile sunt bine venite! Pentru a contribui:

1. Fork repository-ul
2. Creează un branch nou (`git checkout -b feature/nume-feature`)
3. Commit schimbările (`git commit -m 'Adaugă feature nou'`)
4. Push pe branch (`git push origin feature/nume-feature`)
5. Deschide un Pull Request

## 📄 Licență

ISC License - vedeți fișierul LICENSE pentru detalii.

## 👨‍💻 Autor

Legal Doc Summarizer - Dezvoltat pentru a ajuta oamenii să înțeleagă mai bine documentele juridice complexe.

## 📞 Suport

Pentru probleme sau întrebări, deschideți un issue în repository.

---

**Notă**: Această aplicație este un instrument de asistență și nu înlocuiește consultanța juridică profesională.
