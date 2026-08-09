# Lead Generator

O aplicație web pentru generarea automată de lead-uri prin scanarea LinkedIn, X (Twitter) și site-uri web, cu mesaje personalizate generate de OpenAI.

## Funcționalități

- **Scanare LinkedIn**: Caută profiluri profesionale după criterii personalizate
- **Scanare X/Twitter**: Identifică tweet-uri relevante și utilizatori potențiali
- **Scanare Website**: Extrage informații de contact de pe site-uri web
- **Generare Mesaje OpenAI**: Creează mesaje personalizate pentru fiecare lead
- **Dashboard**: Statistici și overview al lead-urilor
- **Management Lead-uri**: CRUD complet pentru lead-uri

## Structura Proiectului

```
lead-generator/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependințe Node.js
├── .env.example          # Exemplu variabile de mediu
├── database/
│   └── db.js             # Configurare SQLite
├── routes/
│   ├── dashboard.js      # Rute dashboard
│   ├── leads.js          # Rute management lead-uri
│   ├── scanners.js       # Rute scanare LinkedIn/Twitter
│   └── website.js        # Rute scanare website
├── services/
│   ├── openaiService.js  # Integrare OpenAI API
│   ├── linkedinService.js # Serviciu LinkedIn
│   ├── twitterService.js  # Serviciu Twitter/X
│   └── websiteScannerService.js # Scanner website
├── views/
│   ├── dashboard.ejs     # Pagina dashboard
│   ├── layout.ejs        # Layout principal
│   ├── leads/
│   │   ├── index.ejs     # Lista lead-uri
│   │   ├── form.ejs      # Formular adăugare/editare
│   │   └── show.ejs      # Detalii lead
│   └── scanners/
│       ├── linkedin.ejs  # Scanner LinkedIn
│       ├── twitter.ejs   # Scanner Twitter
│       └── website.ejs   # Scanner Website
└── public/
    ├── css/
    │   └── style.css     # Stiluri CSS
    └── js/
        └── main.js       # JavaScript frontend
```

## Cerințe

- Node.js 16+ 
- npm sau yarn
- OpenAI API Key
- SQLite (inclus în Node.js)

## Instalare

1. Clonează repository-ul:
```bash
git clone <repository-url>
cd lead-generator
```

2. Instalează dependințele:
```bash
npm install
```

3. Configurează variabilele de mediu:
```bash
cp .env.example .env
```

4. Editează `.env` și adaugă cheia ta OpenAI:
```
OPENAI_API_KEY=sk-your-api-key-here
PORT=3000
SESSION_SECRET=your-secret-key-here
DATABASE_PATH=./database/leads.db
```

5. Pornește aplicația:
```bash
npm start
```

Sau pentru development cu auto-reload:
```bash
npm run dev
```

6. Deschide browser-ul la `http://localhost:3000`

## Utilizare

### Dashboard
- Vizualizează statistici generale
- Vezi lead-uri pe surse
- Accesează rapid scanner-ele

### Scanare LinkedIn
1. Navighează la Scanners → LinkedIn
2. Introdu un query de căutare (ex: "CEO tech startup")
3. Selectează numărul maxim de rezultate
4. Adaugă profilurile ca lead-uri

### Scanare Twitter/X
1. Navighează la Scanners → X/Twitter
2. Caută tweet-uri cu cuvinte cheie relevante
3. Identifică utilizatori interesați
4. Adaugă ca lead-uri

### Scanare Website
1. Navighează la Scanners → Website
2. Introdu URL-ul website-ului
3. Scanner-ul extrage automat:
   - Email-uri
   - Numere de telefon
   - Link-uri social media
   - Informații companie

### Management Lead-uri
- **Adaugă manual**: Completează formularul cu informațiile
- **Editează**: Modifică detaliile lead-urilor existente
- **Generează mesaj**: Folosește AI pentru mesaj personalizat
- **Actualizează status**: New → Contacted → Converted/Lost
- **Șterge**: Elimină lead-uri din baza de date

## API Integration Notes

### LinkedIn
⚠️ **Atenție**: Scraping-ul LinkedIn încalcă Termenii lor de Serviciu. 
În producție, folosește:
- LinkedIn API oficial cu autentificare OAuth 2.0
- Servicii third-party conforme (ex: Proxycurl, ScrapingBee)

### Twitter/X
Necesită cont de developer Twitter:
- Aplică la https://developer.twitter.com
- Obține bearer token pentru API v2
- Implementează rate limiting corespunzător

### OpenAI
- Asigură-te că ai credite suficiente în cont
- Modelul folosit: gpt-3.5-turbo (configurabil)
- Implementat retry logic pentru rate limits

## Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

### leads
- id, name, company, position
- email, phone
- linkedin_url, twitter_handle, website
- source, message, status
- created_at, updated_at

### scans
- id, source, query
- results_count, status
- created_at

## Personalizare

### Culori
Editează variabilele CSS în `public/css/style.css`:
```css
:root {
  --primary-color: #2563eb;
  --success-color: #10b981;
  /* ... */
}
```

### Template-uri
Toate view-urile sunt în format EJS în directorul `views/`

## Securitate

- [ ] Implementează autentificare utilizatori
- [ ] Adaugă rate limiting la API endpoints
- [ ] Validează input-ul utilizatorului
- [ ] Folosește HTTPS în producție
- [ ] Stochează secret keys în environment variables

## License

MIT

## Author

Lead Generator © 2024
