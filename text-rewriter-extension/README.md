# Text Rewriter Pro - Chrome Extension

O extensie Chrome care rescrie instantaneu textul selectat folosind Inteligența Artificială (OpenAI).

## 🚀 Funcționalități

- **Selectare text**: Selectează orice text pe o pagină web
- **Buton flotant**: Apare automat lângă selecție cu opțiunea "Rescrie"
- **3 Variante AI**: Generează automat 3 versiuni rescrise:
  - 📝 **Mai Scurt** - Versiune concisă și directă
  - 💼 **Mai Formal** - Stil profesionist și elegant
  - 🎯 **Mai Persuasiv** - Text convingător și impactant
- **Înlocuire instantanee**: Aplică varianta aleasă direct în pagina web
- **Suport universal**: Funcționează în orice câmp text sau pagină web
- **Meniu contextual**: Click-dreapta pe text selectat → "Rescrie textul"

## 📁 Structura Proiectului

```
text-rewriter-extension/
├── chrome-extension/          # Extensia Chrome
│   ├── manifest.json          # Configurație extensie (v3)
│   ├── background.js          # Service worker backend
│   ├── content.js             # Script pentru interacțiune cu pagina
│   ├── popup.html             # Interfață setări
│   ├── popup.js               # Logică popup
│   ├── styles.css             # Stiluri CSS
│   └── icons/                 # Icoane extensie
│
├── backend/                   # Server Node.js
│   ├── server.js              # Entry point Express
│   ├── package.json           # Dependențe Node
│   ├── .env.example           # Template variabile de mediu
│   ├── routes/
│   │   └── rewrite.js         # Endpoint API /api/rewrite
│   ├── services/
│   │   └── openaiService.js   # Integrare OpenAI API
│   └── config/                # Configurații
│
└── README.md                  # Documentație
```

## 🛠️ Instalare

### 1. Backend Setup

```bash
cd backend

# Copiază fișierul .env.example și completează cu datele tale
cp .env.example .env

# Editează .env și adaugă cheia ta OpenAI
# OPENAI_API_KEY=sk-tuachelaieaici

# Instalează dependențele
npm install

# Pornește serverul
npm start
# Sau pentru development cu auto-reload:
npm run dev
```

Serverul va rula pe `http://localhost:3000`

### 2. Chrome Extension Setup

1. Deschide Chrome și mergi la `chrome://extensions/`
2. Activează **Developer mode** (colțul din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `chrome-extension`
5. Extensia este acum instalată!

### 3. Configurare Extensie

1. Click pe iconița extensiei în toolbar
2. Introdu **OpenAI API Key** (de la https://platform.openai.com)
3. Setează **Backend URL** la `http://localhost:3000` (sau URL-ul tău de producție)
4. Click **Salvează Setările**

## 🔑 Obținere OpenAI API Key

1. Mergi la https://platform.openai.com
2. Loghează-te sau creează un cont
3. Navighează la **API Keys** în dashboard
4. Click **Create new secret key**
5. Copiază cheia și salveaz-o într-un loc sigur
6. ⚠️ **Atenție**: Cheia nu va mai fi afișată din nou!

## 💻 Utilizare

### Metoda 1: Buton Flotant
1. Selectează orice text pe o pagină web
2. Apare un buton violet "✨ Rescrie" deasupra selecției
3. Click pe buton
4. Așteaptă generarea celor 3 variante
5. Click **Aplică această variantă** pe cea dorită

### Metoda 2: Meniu Contextual
1. Selectează textul dorit
2. Click-dreapta pe selecție
3. Alege **Rescrie textul** din meniu
4. Alege varianta preferată

### Metoda 3: În Câmpuri Text
1. Selectează text într-un input/textarea
2. Folosește una din metodele de mai sus
3. Textul va fi înlocuit direct în câmp

## 🎨 Personalizare

### Backend (.env)

```env
OPENAI_API_KEY=sk-...          # Cheia ta OpenAI
PORT=3000                       # Portul serverului
OPENAI_MODEL=gpt-3.5-turbo      # Modelul OpenAI
OPENAI_MAX_TOKENS=500           # Tokeni maximi per răspuns
OPENAI_TEMPERATURE=0.7          # Creativitate (0-1)
```

### Stiluri Disponibile

Poți modifica sau adăuga stiluri în `backend/services/openaiService.js`:

```javascript
const STYLE_PROMPTS = {
  shorter: { ... },
  formal: { ... },
  persuasive: { ... },
  // Adaugă stiluri noi aici
};
```

## 🔧 Depanare

### Extensia nu apare
- Verifică dacă Developer mode este activat
- Reîncarcă extensia din `chrome://extensions/`
- Verifică consolele pentru erori

### Nu generează variante
- Verifică dacă backend-ul rulează (`http://localhost:3000/health`)
- Confirmă că API Key este valid
- Verifică logs-urile backend pentru erori

### Eroare de CORS
- Asigură-te că middleware-ul CORS este activat în backend
- Verifică URL-ul backend în setările extensiei

### Rate Limit Errors
- OpenAI are limite de request-uri pe minut
- Așteaptă câteva secunde între request-uri
- Consideră upgrade la un plan superior OpenAI

## 📊 API Endpoints

### POST /api/rewrite

Generează variante rescrise pentru textul dat.

**Request:**
```json
{
  "text": "Textul original de rescris",
  "styles": ["shorter", "formal", "persuasive"]
}
```

**Response:**
```json
{
  "success": true,
  "original": "Textul original de rescris",
  "variants": [
    {
      "style": "shorter",
      "text": "Versiunea mai scurtă"
    },
    {
      "style": "formal",
      "text": "Versiunea mai formală"
    },
    {
      "style": "persuasive",
      "text": "Versiunea mai persuasivă"
    }
  ],
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### GET /health

Verifică statusul serverului.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## 🔒 Securitate

- **Nu stoca chei API în extensie**: Cheile sunt salvate local în `chrome.storage`
- **Folosește HTTPS în producție**: Pentru backend-ul deployat
- **Rate limiting**: Implementat la nivel de OpenAI API
- **Validare input**: Text limitat la 5000 caractere

## 🚀 Deploy Backend

### Opțiuni de hosting:
- **Railway.app** - Gratuit pentru început
- **Render.com** - Plan free disponibil
- **Heroku** - Alternativă populară
- **VPS propriu** - Control total

### Pași deploy (exemplu Railway):

1. Push codul pe GitHub
2. Conectează repository-ul la Railway
3. Adaugă variabilele de mediu în Railway dashboard
4. Deploy automat la fiecare push

## 📝 License

MIT License - liber de utilizat și modificat

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rog să:
1. Fork proiectul
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Support

Pentru probleme sau întrebări:
- Deschide un issue în repository
- Verifică documentația
- Consultă logs-urile pentru debugging

---

**Creat cu ❤️ folosind OpenAI GPT**
