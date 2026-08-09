# Content Transformer

O aplicație web care transformă conținut scris în multiple formate pentru social media folosind OpenAI API.

## 🚀 Funcționalități

- **Input**: Text (blog post, articol, sau orice conținut scris)
- **Generează automat**:
  - 🐦 Thread pe X/Twitter (10 tweet-uri)
  - 📺 Script pentru YouTube (3-5 minute)
  - 💼 Postare LinkedIn optimizată
  - 📱 Idee creativă pentru Instagram Reel
- **Dashboard** cu istoricul tuturor transformărilor
- **Export** în format text pentru fiecare transformare
- **Ștergere** transformări din istoric

## 🛠️ Tehnologii Folosite

- **Backend**: Node.js + Express
- **Frontend**: EJS + CSS
- **Baza de date**: SQLite (better-sqlite3)
- **AI**: OpenAI API (GPT-4)

## 📁 Structura Proiectului

```
content-transformer/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependințe și configurații
├── .env.example          # Exemplu variabile de mediu
├── database/
│   └── init.js           # Inițializare bază de date SQLite
├── routes/
│   └── main.js           # Rutele aplicației
├── services/
│   └── openaiService.js  # Integrare OpenAI API
├── views/
│   ├── index.ejs         # Dashboard principal
│   ├── new.ejs           # Formular transformare nouă
│   ├── view.ejs          # Detaliile unei transformări
│   └── error.ejs         # Pagină de eroare
└── public/
    └── css/
        └── style.css     # Stiluri CSS
```

## ⚙️ Instalare

### 1. Clonează sau navighează în directorul proiectului

```bash
cd content-transformer
```

### 2. Instalează dependințele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Creează un fișier `.env` în rădăcina proiectului:

```bash
cp .env.example .env
```

Editează `.env` și adaugă cheia ta OpenAI:

```env
OPENAI_API_KEY=sk-your-actual-openai-api-key-here
PORT=3000
SESSION_SECRET=your-secret-key-change-this-in-production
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

## 📖 Utilizare

1. Deschide aplicația în browser
2. Click pe **"Transformare Nouă"**
3. Introdu textul tău (blog post, articol, etc.)
4. Apasă **"Generează Conținut"**
5. Așteaptă ca AI-ul să proceseze conținutul
6. Vizualizează rezultatele în cele 4 formate
7. Copiază conținutul generat sau exportă-l ca fișier text

## 🔑 Obținerea Cheii OpenAI API

1. Mergi la [platform.openai.com](https://platform.openai.com)
2. Creează un cont sau autentifică-te
3. Navighează la API Keys
4. Creează o cheie nouă
5. Copiază cheia în fișierul `.env`

## 📊 Baza de Date

Aplicația folosește SQLite pentru a stoca:
- Conținutul original
- Toate formatele generate
- Data creării fiecărei transformări

Fișierul bazei de date este creat automat la prima rulare: `database/content_transformer.db`

## 🎨 Personalizare

Poți personaliza:
- **Stilurile**: Editează `public/css/style.css`
- **Prompt-urile AI**: Modifică funcțiile din `services/openaiService.js`
- **Template-urile**: Editează fișierele `.ejs` din `views/`

## 🔒 Securitate

- Nu commit-ui niciodată fișierul `.env` în Git
- Schimbă `SESSION_SECRET` în producție
- Folosește HTTPS în producție
- Rate limiting recomandat pentru API

## 🐛 Depanare

**Eroare: "Invalid API key"**
- Verifică dacă cheia OpenAI este corectă în `.env`
- Asigură-te că ai credite în contul OpenAI

**Eroare: "Database locked"**
- Închide aplicația
- Șterge fișierul `database/content_transformer.db`
- Repornește aplicația

**Eroare: "Port already in use"**
- Schimbă portul în `.env`
- Sau oprește alte aplicații care folosesc portul 3000

## 📝 License

MIT

## 👨‍💻 Autor

Creat pentru transformarea eficientă a conținutului în multiple formate de social media.

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rog să:
1. Fork-ul proiectului
2. Creezi un branch nou (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschizi un Pull Request

---

**Notă**: Această aplicație necesită un cont OpenAI cu acces la API și credite disponibile.
