# AI All-in-One Platform

O platformă web completă care integrează 10 funcționalități AI într-un singur proiect.

## Funcționalități

1. **AI Content Repurposer** - Transformă blog post-uri în thread-uri X, scripturi YouTube, postări LinkedIn și Reel-uri Instagram
2. **AI Lead Generation Agent** - Analizează profiluri LinkedIn, X și site-uri pentru lead-uri calificate
3. **AI Resume & Cover Letter Builder** - Generează CV-uri optimizate ATS și scrisori de intenție personalizate
4. **AI Meeting Scheduler** - Coordonează calendare și programează întâlniri automate
5. **AI Social Media Post Generator** - Creează postări pentru toate platformele cu imagini și hashtag-uri
6. **AI Translation & Localization** - Traduce și adaptează cultural conținut (RO, RU, EN, FR, DE, ES)
7. **AI Legal Document Summarizer** - Rezumă contracte și documente legale în limbaj simplu
8. **AI E-commerce Product Description** - Generează descrieri pentru Shopify, eMAG, OLX
9. **AI Email Inbox Manager** - Clasifică email-uri și generează răspunsuri automate
10. **AI Code Assistant** - Completează, debughează și explică cod (JS, Python, Java, C++)

## Tehnologii Utilizate

- **Backend:** Node.js + Express
- **Frontend:** EJS + CSS (Dashboard Admin)
- **Baza de date:** SQLite
- **API AI:** OpenAI GPT-4
- **Integrări:** Google Calendar API, Microsoft Outlook API, Gmail API

## Instalare

### Cerințe preliminare
- Node.js >= 16.x
- npm sau yarn
- Cont OpenAI cu API Key

### Pași de instalare

1. Clonează repository-ul:
```bash
cd /workspace
```

2. Instalează dependențele:
```bash
npm install
```

3. Copiază fișierul de configurare:
```bash
cp .env.example .env
```

4. Configurează variabilele de mediu în `.env`:
```
OPENAI_API_KEY=sk-your-api-key-here
PORT=3000
NODE_ENV=development
SESSION_SECRET=your-secret-key
```

5. Pornește serverul:
```bash
npm start
```

Sau pentru development cu auto-reload:
```bash
npm run dev
```

6. Deschide browserul la `http://localhost:3000`

## Structura Proiectului

```
/workspace
├── app.js                 # Fișier principal Express
├── package.json           # Dependențe și configurații
├── .env.example          # Exemplu variabile de mediu
├── README.md             # Documentație
├── config/
│   └── database.js       # Configurare SQLite
├── routes/
│   ├── index.js          # Ruta dashboard
│   ├── contentRepurposer.js
│   ├── leadGen.js
│   ├── resumeBuilder.js
│   ├── meetingScheduler.js
│   ├── socialMedia.js
│   ├── translation.js
│   ├── legalDoc.js
│   ├── ecommerce.js
│   ├── emailManager.js
│   └── codeAssistant.js
├── services/
│   └── OpenAIService.js  # Serviciu AI centralizat
├── views/
│   └── pages/
│       ├── dashboard.ejs
│       ├── content-repurposer.ejs
│       ├── error.ejs
│       └── ... (alte pagini)
├── public/
│   └── css/
│       └── style.css     # Stiluri globale
└── data/
    └── ai_platform.db    # Baza de date SQLite
```

## Endpoint-uri API

### Content Repurposer
- `GET /api/content-repurposer` - Pagină interfață
- `POST /api/content-repurposer/generate` - Generează conținut
- `GET /api/content-repurposer/projects` - Listează proiecte

### Lead Generation
- `GET /api/lead-gen` - Pagină interfață
- `POST /api/lead-gen/analyze` - Analizează lead
- `GET /api/lead-gen/leads` - Listează lead-uri

### Resume Builder
- `GET /api/resume-builder` - Pagină interfață
- `POST /api/resume-builder/build` - Generează CV

### Meeting Scheduler
- `GET /api/meeting-scheduler` - Pagină interfață
- `POST /api/meeting-scheduler/schedule` - Programează întâlnire
- `GET /api/meeting-scheduler/meetings` - Listează întâlniri

### Social Media
- `GET /api/social-media` - Pagină interfață
- `POST /api/social-media/generate` - Generează postare
- `GET /api/social-media/posts` - Listează postări

### Translation
- `GET /api/translation` - Pagină interfață
- `POST /api/translation/translate` - Traduce text
- `GET /api/translation/history` - Istoric traduceri

### Legal Document
- `GET /api/legal-doc` - Pagină interfață
- `POST /api/legal-doc/summarize` - Rezumă document
- `GET /api/legal-doc/documents` - Listează documente

### E-commerce
- `GET /api/ecommerce` - Pagină interfață
- `POST /api/ecommerce/generate` - Generează descriere
- `GET /api/ecommerce/products` - Listează produse

### Email Manager
- `GET /api/email-manager` - Pagină interfață
- `POST /api/email-manager/classify` - Clasifică email
- `GET /api/email-manager/emails` - Listează email-uri

### Code Assistant
- `GET /api/code-assistant` - Pagină interfață
- `POST /api/code-assistant/assist` - Asistență cod
- `GET /api/code-assistant/snippets` - Istoric snippet-uri

## Limbi Suportate pentru Traduceri

- Română (ro)
- Rusă (ru)
- Engleză (en)
- Franceză (fr)
- Germană (de)
- Spaniolă (es)

## Platforme E-commerce Suportate

- Shopify
- eMAG
- OLX

## Limbaje de Programare Suportate

- JavaScript
- Python
- Java
- C++
- TypeScript
- Go
- Rust

## Securitate

- Toate cheile API trebuie stocate în `.env`
- Session secret trebuie schimbat în producție
- Rate limiting recomandat pentru API calls
- HTTPS obligatoriu în producție

## Contribuție

1. Fork the project
2. Creează un branch (`git checkout -b feature/new-feature`)
3. Commit changes (`git commit -am 'Add new feature'`)
4. Push to branch (`git push origin feature/new-feature`)
5. Deschide un Pull Request

## Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## Contact

Pentru suport sau întrebări, deschide un issue în repository.
