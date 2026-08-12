# Email AI Composer

O extensie Chrome pentru compunerea emailurilor cu ajutorul Inteligenței Artificiale. Generează automat 3 variante de email cu tonuri diferite (formal, casual, persuasiv) bazate pe subiectul și punctele cheie furnizate.

## 🌟 Funcționalități

- **Detectare automată** a providerului de email (Gmail, Outlook, Yahoo)
- **Buton "Scrie cu AI"** integrat în toolbar-ul emailului
- **Generare 3 variante** cu tonuri diferite:
  - 📋 Formal - pentru corespondență oficială
  - 😊 Casual - pentru comunicări relaxate
  - 💡 Persuasiv - pentru vânzări și convingere
- **Inserare automată** a emailului generat în corpul mesajului
- **Istoric local** al emailurilor generate (salvat în chrome.storage și SQLite)
- **Interfață modernă** și intuitivă
- **Suport pentru limba română**

## 📁 Structura Proiectului

```
email-ai-composer/
├── extension/                    # Extensia Chrome
│   ├── manifest.json            # Configurație extensie (v3)
│   ├── background.js            # Service worker
│   ├── content.js               # Content script
│   ├── styles.css               # Stiluri UI
│   ├── popup.html               # Interfață popup
│   ├── popup.js                 # Logică popup
│   └── icons/                   # Iconițe extensie
│
├── backend/                     # Server Node.js
│   ├── server.js               # Entry point
│   ├── package.json            # Dependințe
│   ├── config/
│   │   └── index.js           # Configurații
│   ├── models/
│   │   └── EmailDatabase.js   # Model SQLite
│   ├── services/
│   │   └── EmailGenerator.js  # Serviciu OpenAI
│   ├── routes/
│   │   ├── index.js          # Route principale
│   │   └── email.js          # Route email
│   └── scripts/
│       └── init-database.js  # Inițializare DB
│
├── .env.example               # Template variabile de mediu
└── README.md                  # Acest fișier
```

## 🚀 Instalare

### 1. Configurare Backend

```bash
cd email-ai-composer/backend

# Instalează dependințele
npm install

# Copiază fișierul de environment
cp ../.env.example .env

# Editează .env și adaugă cheia OpenAI
# OPENAI_API_KEY=sk-your-api-key-here

# Inițializează baza de date
npm run init-db

# Pornește serverul
npm start
```

Serverul va rula pe `http://localhost:3000`

### 2. Instalare Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **"Developer mode"** (buton în dreapta sus)
3. Click pe **"Load unpacked"**
4. Selectează folderul `email-ai-composer/extension`
5. Extensia va apărea în lista de extensii

### 3. Generare Iconițe (Opțional)

```bash
cd email-ai-composer/extension/icons
./generate-icons.sh
```

## 🔑 Obținere API Key OpenAI

1. Mergi la [platform.openai.com](https://platform.openai.com)
2. Creează un cont sau autentifică-te
3. Navighează la API Keys
4. Creează o cheie nouă
5. Copiază cheia în fișierul `.env` din backend

## 📖 Utilizare

1. **Deschide Gmail, Outlook sau Yahoo Mail**
2. **Click pe "Compune"** pentru a crea un email nou
3. **Click pe butonul "🤖 Scrie cu AI"** din toolbar
4. **Completează**:
   - Subiectul emailului
   - Punctele cheie de inclus
   - Destinatarul (opțional)
5. **Click pe "Generează variante"**
6. **Alege varianta preferată** și click pe "Inserează"
7. **Personalizează** dacă este necesar și trimite emailul

## 🔍 Consultare Istoric

- Click pe iconița extensiei în browser
- Vei vedea istoricul emailurilor generate
- Poți căuta sau șterge intrări din istoric

## ⚙️ Configurare Avansată

### Variabile de Mediu Backend

| Variabilă | Default | Descriere |
|-----------|---------|-----------|
| `OPENAI_API_KEY` | - | Cheia API OpenAI (obligatoriu) |
| `OPENAI_MODEL` | `gpt-4` | Modelul OpenAI de utilizat |
| `OPENAI_MAX_TOKENS` | `1000` | Număr maxim de tokenuri în răspuns |
| `OPENAI_TEMPERATURE` | `0.7` | Creativitate (0-1) |
| `PORT` | `3000` | Portul serverului |
| `HOST` | `localhost` | Host-ul serverului |

### Personalizare Tone

Poți modifica tonurile în `backend/services/EmailGenerator.js`:

```javascript
const tones = [
  { name: 'formal', label: 'Formal' },
  { name: 'casual', label: 'Casual' },
  { name: 'persuasive', label: 'Persuasiv' },
  // Adaugă tone noi aici
];
```

## 🛠️ Dezvoltare

### Backend Development

```bash
cd backend
npm run dev  # Rulează cu nodemon (auto-reload)
```

### Extensie Development

1. Modifică fișierele din `extension/`
2. În `chrome://extensions/`, click pe butonul de refresh al extensiei
3. Reîncarcă pagina de email pentru a vedea schimbările

## 📝 API Endpoints

### Backend API

| Endpoint | Method | Descriere |
|----------|--------|-----------|
| `/api/health` | GET | Verifică statusul serverului |
| `/api/generate` | POST | Generează variante de email |
| `/api/history` | GET | Obține istoricul |
| `/api/history/:id` | GET | Obține un email specific |
| `/api/history/:id` | DELETE | Șterge un email |
| `/api/history` | DELETE | Șterge tot istoricul |
| `/api/search?q=query` | GET | Caută în istoric |

### Exemplu Request

```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Întâlnire proiect",
    "points": "- Discutăm progresul\n- Stabilim next steps\n- Deadline săptămâna viitoare",
    "recipient": "Echipa de dezvoltare"
  }'
```

## 🔒 Securitate

- **API Key-ul OpenAI** nu este stocat în extensie
- Toate apelările AI se fac prin backend-ul local
- Istoricul este stocat local (chrome.storage + SQLite)
- Nu se transmit date către servere externe în afară de OpenAI API

## 🐛 Troubleshooting

### Extensia nu vede butonul "Scrie cu AI"
- Reîncarcă pagina de email (F5)
- Verifică consolele pentru erori (F12)
- Asigură-te că ești pe domeniul corect (gmail.com, outlook.com, yahoo.com)

### Eroare la generarea emailului
- Verifică dacă backend-ul rulează (`http://localhost:3000/api/health`)
- Verifică dacă API Key-ul OpenAI este configurat corect
- Verifică logs-urile backend-ului

### Backend-ul nu pornește
- Verifică dacă portul 3000 este liber
- Asigură-te că ai instalat toate dependințele (`npm install`)
- Verifică fișierul `.env`

## 📄 Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rog să:

1. Fork-uiești proiectul
2. Creezi un branch pentru feature-ul tău (`git checkout -b feature/AmazingFeature`)
3. Commit-uiești schimbările (`git commit -m 'Add some AmazingFeature'`)
4. Push-uiești branch-ul (`git push origin feature/AmazingFeature`)
5. Deschizi un Pull Request

## 📞 Contact

Pentru întrebări sau suport, te rog să deschizi un issue în repository.

---

**Creat cu ❤️ pentru productivitate mai mare în inbox!**
