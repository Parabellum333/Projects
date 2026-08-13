# Page to AI Prompt - Chrome Extension

O extensie Chrome care extrage conținutul paginilor web și îl formatează ca prompt optimizat pentru AI, cu suport pentru instrucțiuni personalizate și procesare prin OpenAI.

## 🚀 Funcționalități

- **Extragere inteligentă** - Extrage titlu, URL, meta descriere, conținut principal, headere, link-uri și imagini
- **Formatare AI-ready** - Formatează conținutul ca prompt optimizat pentru modele AI
- **Instrucțiuni personalizate** - Adaugă instrucțiuni specifice înainte de export (rezumat, analiză, traducere, etc.)
- **Procesare cu OpenAI** - Folosește AI pentru a extrage doar părțile relevante și a îmbunătăți promptul
- **Export flexibil** - Copiază în clipboard sau salvează local ca fișier Markdown
- **Preset-uri rapide** - Butoane predefinite pentru sarcini comune (rezumat, puncte cheie, analiză, traducere)

## 📁 Structura Proiectului

```
page-to-prompt/
├── extension/                  # Extensia Chrome
│   ├── manifest.json          # Configurație extensie (v3)
│   ├── popup.html             # Interfața popup
│   ├── styles/
│   │   └── popup.css          # Stiluri popup
│   ├── scripts/
│   │   ├── content.js         # Content script (extragere)
│   │   ├── background.js      # Service worker (comunicare)
│   │   └── popup.js           # Logică interfață
│   └── assets/                # Iconițe (16x16, 48x48, 128x128)
│
└── backend/                    # Backend Node.js
    ├── server.js              # Server Express
    ├── package.json           # Dependențe Node
    ├── .env.example           # Variabile de mediu
    ├── routes/
    │   └── ai.js              # Route-uri API AI
    └── services/
        └── openai.js          # Service OpenAI
```

## 🔧 Instalare

### 1. Clonează repository-ul

```bash
cd page-to-prompt
```

### 2. Configurează Backend-ul

```bash
cd backend

# Instalează dependențele
npm install

# Copiază fișierul de environment
cp .env.example .env

# Editează .env și adaugă cheia ta OpenAI
nano .env
```

În `.env`, setează:
```
OPENAI_API_KEY=sk-your-actual-api-key-here
PORT=3001
DEFAULT_MODEL=gpt-4o-mini
```

### 3. Pornește Backend-ul

```bash
# Development mode (cu auto-reload)
npm run dev

# Sau production mode
npm start
```

Backend-ul va rula pe `http://localhost:3001`

### 4. Instalează Extensia în Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `extension/` din proiect
5. Extensia ar trebui să apară în lista de extensii

## 📖 Utilizare

### Pasul 1: Deschide o pagină web
Navighează la orice pagină web din care vrei să extragi conținut.

### Pasul 2: Deschide extensia
Click pe iconița extensiei în bara de instrumente Chrome.

### Pasul 3: Configurează opțiunile
- **Instrucțiuni personalizate**: Scrie instrucțiuni specifice sau folosește preset-urile
- **Opțiuni AI**: Activează/dezactivează procesarea cu AI
- **Include link-uri**: Adaugă link-uri importante la export
- **Include imagini**: Adaugă descrieri de imagini

### Pasul 4: Extrage conținutul
Apasă butonul **"Extrage Conținut"** și așteaptă procesarea.

### Pasul 5: Exportă
- **Copiază în Clipboard**: Pentru paste rapid în ChatGPT, Claude, etc.
- **Salvează Local**: Descarcă ca fișier `.md` (Markdown)

## 🎯 Exemple de Instrucțiuni

### Rezumat
```
Fă un rezumat concis al acestui conținut, evidențiind punctele principale.
```

### Analiză SEO
```
Analizează acest conținut din perspectiva SEO și identifică oportunități de îmbunătățire.
```

### Extrage Entități
```
Extrage toate numele de persoane, companii și produse menționate.
```

### Pregătire pentru Blog
```
Transformă acest conținut într-un articol de blog structurat, cu introducere, cuprins și concluzie.
```

## 🔑 API Endpoints

Backend-ul expune următoarele endpoint-uri:

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/health` | Health check |
| POST | `/api/ai/process` | Procesează conținut cu AI |
| POST | `/api/ai/extract` | Extrage informații specifice |
| GET | `/api/ai/models` | Listează modele disponibile |

### Exemplu cerere API

```bash
curl -X POST http://localhost:3001/api/ai/process \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "content": {
      "title": "Titlu Pagină",
      "url": "https://example.com",
      "mainContent": "Conținutul paginii..."
    },
    "customInstructions": "Fă un rezumat",
    "model": "gpt-4o-mini"
  }'
```

## ⚙️ Configurare Avansată

### Variabile de Mediu Backend

| Variabilă | Default | Descriere |
|-----------|---------|-----------|
| `OPENAI_API_KEY` | - | Cheia ta API OpenAI |
| `PORT` | 3001 | Portul serverului |
| `NODE_ENV` | development | Mediul de rulare |
| `DEFAULT_MODEL` | gpt-4o-mini | Modelul AI default |
| `MAX_TOKENS` | 4000 | Tokeni maximi per răspuns |
| `TEMPERATURE` | 0.7 | Creativitate AI (0-2) |
| `RATE_LIMIT_MAX_REQUESTS` | 100 | Cereri maxime per fereastră |
| `CORS_ORIGIN` | * | Origine permisă pentru CORS |

### Permisiuni Extensie

Extensia cere următoarele permisiuni:
- `activeTab` - Acces la tab-ul activ
- `scripting` - Injectare scripturi
- `storage` - Stocare setări locale
- `clipboardWrite` - Copiere în clipboard
- `<all_urls>` - Acces la toate paginile web

## 🛠️ Dezvoltare

### Modifică Extensia

După modificări:
1. Mergi la `chrome://extensions/`
2. Click pe butonul de refresh la extensie
3. Reîncarcă pagina test

### Modifică Backend-ul

Cu `npm run dev`, serverul se reîncarcă automat la schimbări.

### Debugging

**Extensie:**
- Deschide popup-ul → Click dreapta → Inspect
- Console logs apar în DevTools

**Background Script:**
- `chrome://extensions/` → Service Worker → Inspect

**Backend:**
- Log-urile apar în terminalul unde rulează serverul

## 📝 Note Importante

1. **Cheia API OpenAI** este necesară doar pentru funcționalitățile AI avansate. Extensia funcționează și fără ea pentru extragerea basic.

2. **Rate Limiting**: OpenAI are limite de requeste. Pentru utilizare intensă, consideră upgrade la plan paid.

3. **Securitate**: Nu partaja niciodată cheia ta API. Backend-ul rulează local, deci cheia rămâne pe mașina ta.

4. **Performanță**: Pentru pagini foarte mari (>10k cuvinte), conținutul este trunchiat automat.

## 🐛 Troubleshooting

### "Eroare la conexiunea cu backend-ul"
- Verifică dacă backend-ul rulează (`npm start`)
- Verifică portul în `background.js` (trebuie să corespundă cu PORT din .env)

### "Cheie API invalidă"
- Verifică că OPENAI_API_KEY este corectă în `.env`
- Asigură-te că ai credite în contul OpenAI

### "Extensia nu apare în Chrome"
- Activează Developer mode în `chrome://extensions/`
- Verifică că `manifest.json` este valid

### "Conținutul nu se extrage corect"
- Unele site-uri folosesc protecții anti-scraping
- Încearcă să reîncarci pagina și să extragi din nou

## 📄 Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rog să:
1. Fork repository-ul
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

---

**Creat cu ❤️ pentru comunitatea developerilor**
