# Meeting Tabs Summarizer 📝

O extensie Chrome care generează automat rezumate pentru tab-urile de întâlniri folosind OpenAI API.

## Funcționalități

- 🔍 **Detectare automată** a tab-urilor de întâlniri (Google Meet, Zoom, Google Docs, Teams, Slack)
- 🤖 **Generare rezumat AI** folosind OpenAI GPT
- 📋 **Sidebar integrat** pentru vizualizarea rezumatelor
- ✅ **Extragere sarcini de acțiune** din conversații și documente
- 💾 **Salvare în baza de date** SQLite pentru istoric
- 📤 **Export rezumate** în format JSON

## Structura Proiectului

```
meeting-tabs-summarizer/
├── extension/                  # Extensia Chrome
│   ├── manifest.json          # Configurație extensie (Manifest V3)
│   ├── background.js          # Service worker
│   ├── content.js             # Content script pentru pagini
│   ├── popup.html             # Interfață popup
│   ├── popup.js               # Logică popup
│   ├── sidebar.html           # Interfață sidebar
│   ├── sidebar.js             # Logică sidebar
│   └── icons/                 # Iconițe extensie
│
├── backend/                    # Backend Node.js
│   ├── server.js              # Server Express
│   ├── package.json           # Dependințe Node.js
│   ├── routes/
│   │   ├── summarize.js       # Endpoint-uri rezumat
│   │   └── actionItems.js     # Endpoint-uri sarcini
│   ├── services/
│   │   └── openai.js          # Serviciu OpenAI
│   ├── models/
│   │   └── database.js        # Model SQLite
│   └── data/                  # Baza de date SQLite
│
├── .env.example               # Template variabile de mediu
└── README.md                  # Această documentație
```

## Instalare

### 1. Configurare Backend

```bash
cd backend

# Instalează dependințele
npm install

# Copiază fișierul de environment
cp ../.env.example .env

# Editează .env și adaugă cheia OpenAI
# OPENAI_API_KEY=sk-your-api-key-here

# Pornește serverul
npm start
```

Serverul va rula pe `http://localhost:3001`

### 2. Instalare Extensie Chrome

1. Deschide Chrome și mergi la `chrome://extensions/`
2. Activează **Developer mode** (colțul din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `extension/`
5. Extensia ar trebui să apară în lista de extensii

## Utilizare

### Pasul 1: Detectare Tab-uri
1. Deschide tab-uri cu întâlniri (Google Meet, Zoom, etc.)
2. Click pe iconița extensiei
3. Apasă **🔍 Detectează Tab-uri Întâlniri**

### Pasul 2: Generare Rezumat
1. Apasă **🤖 Generează Rezumat AI**
2. Așteaptă procesarea (poate dura câteva secunde)
3. Sidebar-ul se va deschide automat cu rezumatul

### Pasul 3: Gestionare Sarcini
1. Vizualizează sarcinile de acțiune extrase
2. Bifează sarcinile completate
3. Salvează sau exportă rezumatul

## Platforme Suportate

| Platformă | Detectare | Extrage Conținut | Rezumat Chat |
|-----------|-----------|------------------|--------------|
| Google Meet | ✅ | ✅ | ✅ |
| Zoom | ✅ | ✅ | ✅ |
| Google Docs | ✅ | ✅ | ✅ |
| Google Chat | ✅ | ✅ | ✅ |
| Microsoft Teams | ✅ | ✅ | ⚠️ Limitat |
| Slack | ✅ | ✅ | ✅ |

## API Endpoints

### Summaries

```bash
# Generează rezumat
POST http://localhost:3001/api/summarize
Content-Type: application/json

{
  "content": {
    "meetingTabs": [...]
  }
}

# Obține toate rezumatele
GET http://localhost:3001/api/summaries

# Șterge un rezumat
DELETE http://localhost:3001/api/summaries/:id
```

### Action Items

```bash
# Salvează sarcini
POST http://localhost:3001/api/action-items
Content-Type: application/json

{
  "actionItems": [
    {
      "title": "Task title",
      "assignee": "John Doe",
      "priority": "high"
    }
  ]
}

# Obține sarcini
GET http://localhost:3001/api/action-items

# Actualizează o sarcină
PUT http://localhost:3001/api/action-items/:id

# Șterge o sarcină
DELETE http://localhost:3001/api/action-items/:id
```

## Variabile de Mediu

| Variabilă | Descriere | Default |
|-----------|-----------|---------|
| `OPENAI_API_KEY` | Cheia API OpenAI | *Required* |
| `OPENAI_MODEL` | Modelul OpenAI | `gpt-4o-mini` |
| `OPENAI_MAX_TOKENS` | Token-uri maxime | `2000` |
| `OPENAI_TEMPERATURE` | Temperatura AI | `0.7` |
| `PORT` | Port server | `3001` |
| `DB_PATH` | Cale bază de date | `./data/meeting_summarizer.db` |

## Dezvoltare

### Backend Development

```bash
cd backend
npm run dev  # Cu nodemon pentru auto-reload
```

### Extensie Development

1. La `chrome://extensions/`, click pe **Reload** după fiecare modificare
2. Pentru debug, click pe **Inspect views** lângă extensie

## Troubleshooting

### Extensia nu detectează tab-urile
- Verifică permisiunile în `chrome://extensions/`
- Asigură-te că tab-urile sunt pe domenii suportate

### Rezumatul nu se generează
- Verifică dacă backend-ul rulează (`http://localhost:3001/health`)
- Verifică cheia OpenAI în `.env`
- Consultă consolele pentru erori

### Eroare CORS
- Asigură-te că backend-ul permite originea extensiei
- Verifică configurația CORS în `server.js`

## Securitate

⚠️ **Important**: 
- Nu comite niciodată `.env` cu chei API reale
- Folosește HTTPS în producție
- Rate limiting este recomandat pentru API

## License

MIT License - vezi fișierul LICENSE pentru detalii.

## Contribuții

Contribuțiile sunt binevenite! Te rog să:
1. Fork proiectul
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

---

Creat cu ❤️ pentru productivitate în întâlniri
