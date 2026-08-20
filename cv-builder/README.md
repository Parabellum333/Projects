# CV Builder - Aplicație Web pentru Creare CV și Scrisoare de Intenție

O aplicație web completă care utilizează inteligența artificială (OpenAI) pentru a optimiza CV-urile și a genera scrisori de intenție personalizate.

## 🚀 Funcționalități

- **Upload CV Existent**: Încarcă CV-ul tău în format PDF sau text
- **Extrage Keyword-uri**: Analizăm descrierea jobului și extragem cuvintele cheie importante
- **Optimizare AI**: Optimizăm CV-ul tău cu keyword-urile din job description folosind OpenAI GPT-4o-mini
- **Scrisoare de Intenție**: Generăm o scrisoare de intenție personalizată pentru fiecare job
- **Export Multiplu**: Descarcă CV-ul și scrisoarea în format PDF sau DOCX
- **Dashboard & Istoric**: Urmărește toate CV-urile și scrisorile generate într-un singur loc
- **Autentificare Secure**: Sistem de login/înregistrare cu parole criptate

## 🛠️ Tehnologii Utilizate

### Backend
- **Node.js** + **Express** - Framework web
- **SQLite** - Baza de date
- **OpenAI API** - Inteligență artificială pentru generare conținut
- **pdfkit** - Generare fișiere PDF
- **docx** - Generare fișiere DOCX
- **bcryptjs** - Criptare parole
- **multer** - Upload fișiere
- **pdf-parse** - Extracție text din PDF

### Frontend
- **EJS** - Template engine
- **CSS3** - Styling modern și responsive
- **JavaScript Vanilla** - Interactivitate

## 📁 Structura Proiectului

```
cv-builder/
├── app.js                 # Fișierul principal al aplicației
├── package.json           # Dependințe și configurație
├── .env.example          # Exemplu variabile de mediu
├── database/
│   └── init.js           # Inițializare bază de date SQLite
├── routes/
│   ├── index.js          # Rute principale
│   ├── auth.js           # Autentificare (login/register)
│   ├── cv.js             # Procesare CV și export
│   └── dashboard.js      # Dashboard și istoric
├── services/
│   ├── openaiService.js  # Integrare OpenAI API
│   ├── exportService.js  # Generare PDF și DOCX
│   └── pdfService.js     # Procesare fișiere PDF
├── views/
│   ├── index.ejs         # Pagina principală (landing)
│   ├── error.ejs         # Pagină de eroare
│   ├── layouts/
│   │   └── main.ejs      # Layout principal
│   ├── auth/
│   │   ├── login.ejs     # Login
│   │   └── register.ejs  # Înregistrare
│   ├── cv/
│   │   └── builder.ejs   # CV Builder
│   └── dashboard/
│       ├── index.ejs     # Dashboard principal
│       ├── history.ejs   # Istoric proiecte
│       └── project-detail.ejs  # Detalii proiect
└── public/
    ├── css/
    │   └── style.css     # Stiluri CSS
    ├── js/
    │   ├── main.js       # JavaScript global
    │   └── cv-builder.js # JavaScript specific CV Builder
    └── exports/          # Fișiere exportate temporar
```

## ⚙️ Instalare

### 1. Clonează repository-ul

```bash
cd cv-builder
```

### 2. Instalează dependințele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env`:

```env
OPENAI_API_KEY=sk-your-openai-api-key-here
PORT=3000
SESSION_SECRET=your-secret-key-change-in-production
DATABASE_PATH=./database/cv_builder.db
```

### 4. Pornește aplicația

```bash
# Pentru dezvoltare (cu auto-reload)
npm run dev

# Sau pentru producție
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## 📖 Utilizare

### 1. Înregistrare / Login
- Creează un cont nou sau autentifică-te cu unul existent

### 2. Încarcă CV-ul
- Accesează pagina "CV Builder"
- Încarcă un fișier PDF/TXT sau copiază textul CV-ului tău

### 3. Adaugă Descrierea Jobului
- Introdu descrierea jobului la care vrei să aplici
- Opțional: extrage keyword-urile automat cu AI

### 4. Optimizează CV-ul
- Apasă "Optimizează CV-ul" pentru a genera versiunea optimizată
- AI-ul va integra natural keyword-urile din job description

### 5. Generează Scrisoare de Intenție
- Completează numele companiei și poziția
- Generează o scrisoare personalizată automat

### 6. Exportă
- Descarcă CV-ul și/sau scrisoarea în format PDF sau DOCX

## 🗄️ Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

- **users** - Utilizatori (email, password hash)
- **cvs** - CV-uri (original și optimizat)
- **cover_letters** - Scrisori de intenție
- **projects** - Proiecte/istoric generări

Baza de date se creează automat la prima rulare.

## 🔐 Securitate

- Parolele sunt criptate cu bcryptjs
- Sesiuni securizate cu express-session
- Validare input cu express-validator
- Protecție CSRF prin sesiuni

## 📝 API Endpoints

### Auth
- `GET /auth/login` - Pagina de login
- `POST /auth/login` - Procesare login
- `GET /auth/register` - Pagina de înregistrare
- `POST /auth/register` - Procesare înregistrare
- `GET /auth/logout` - Logout

### CV Builder
- `GET /cv` - Pagina CV Builder
- `POST /cv/process-cv` - Procesare upload CV
- `POST /cv/extract-keywords` - Extrage keyword-uri din job description
- `POST /cv/optimize-cv` - Optimizează CV cu AI
- `POST /cv/generate-cover-letter` - Generează scrisoare de intenție
- `GET /cv/export-pdf/:type/:id` - Export PDF
- `GET /cv/export-docx/:type/:id` - Export DOCX

### Dashboard
- `GET /dashboard` - Dashboard principal
- `GET /dashboard/history` - Istoric complet
- `GET /dashboard/project/:id` - Detalii proiect
- `DELETE /dashboard/project/:id` - Ștergere proiect

## 🎨 Personalizare

Poți personaliza aspectul aplicației editând fișierul `public/css/style.css`. Culorile principale sunt definite ca variabile CSS în root:

```css
:root {
  --primary-color: #4f46e5;
  --primary-hover: #4338ca;
  --secondary-color: #6b7280;
  --success-color: #10b981;
  --error-color: #ef4444;
}
```

## 🤖 Configurare OpenAI

Aplicația folosește modelul `gpt-4o-mini` pentru toate generările. Poți modifica modelul în `services/openaiService.js` dacă ai nevoie de alte capabilități.

## 📄 Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## 👨‍💻 Contribuție

Contribuțiile sunt binevenite! Te rugăm să:

1. Fork-uiești repository-ul
2. Creezi un branch pentru feature-ul tău (`git checkout -b feature/AmazingFeature`)
3. Comite modificările (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschizi un Pull Request

## 🐛 Probleme și Support

Dacă întâmpini probleme, te rugăm să deschizi un issue în repository cu:
- Descrierea problemei
- Pașii pentru a reproduce
- Versiunea Node.js
- Orice erori din console

---

**Creat cu ❤️ folosind Node.js, Express și OpenAI**
