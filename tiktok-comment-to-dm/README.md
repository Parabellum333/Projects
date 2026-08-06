# TikTok Comment to DM Bot

Un bot automatizat care transformă comentariile de pe TikTok în lead-uri prin trimiterea automată de mesaje directe (DM).

## 🎯 Funcționalități

- **Monitorizare comentarii**: Verifică automat comentariile la un videoclip specific
- **Filtrare inteligentă**: Detectează comentariile care conțin keyword-uri configurabile (ex: "vrei", "preț", "interesat")
- **DM automat**: Trimite mesaje personalizate utilizatorilor interesați
- **Personalizare**: Mesajele includ numele utilizatorului și link-ul către ofertă
- **Rate limiting**: Limitează trimiterea la maxim 5 DM-uri/oră pentru a evita restricțiile
- **Tracking lead-uri**: Salvează toate lead-urile într-o bază de date SQLite
- **Dashboard web**: Interfață modernă pentru monitorizarea statisticiolor și controlul botului

## 📁 Structura Proiectului

```
tiktok-comment-to-dm/
├── app.js                 # Aplicația principală Express
├── package.json           # Dependințe Node.js
├── .env.example          # Template pentru variabile de mediu
├── config/
│   └── index.js          # Configurație aplicație
├── models/
│   ├── database.js       # Inițializare SQLite
│   ├── Lead.js           # Model lead-uri
│   ├── Comment.js        # Model comentarii
│   └── DMLog.js          # Model log DM-uri
├── services/
│   ├── tiktok.js         # Serviciu TikTok API
│   └── bot.js            # Logica principală a botului
├── routes/
│   ├── views.js          # Route pentru pagini web
│   ├── api.js            # API endpoints
│   └── bot.js            # Route pentru control bot
├── views/
│   ├── dashboard.ejs     # Dashboard principal
│   ├── leads.ejs         # Pagină leads
│   ├── comments.ejs      # Monitorizare comentarii
│   ├── settings.ejs      # Configurare
│   └── error.ejs         # Pagină eroare
└── public/
    ├── css/
    │   └── style.css     # Stiluri dashboard
    └── js/
        ├── dashboard.js  # JavaScript dashboard
        ├── leads.js      # JavaScript pagină leads
        ├── comments.js   # JavaScript monitorizare
        └── settings.js   # JavaScript setări
```

## 🚀 Instalare

### 1. Clone și instalare dependințe

```bash
cd tiktok-comment-to-dm
npm install
```

### 2. Configurare variabile de mediu

Copiază fișierul `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env` cu credențialele tale TikTok:

```env
# TikTok API Configuration
TIKTOK_CLIENT_KEY=your_client_key_here
TIKTOK_CLIENT_SECRET=your_client_secret_here
TIKTOK_ACCESS_TOKEN=your_access_token_here

# Server Configuration
PORT=3000
NODE_ENV=development

# Bot Configuration
VIDEO_ID=your_video_id_here
KEYWORDS=vrei,preț,interesat,mai multe,details
DM_MESSAGE=Salut {username}! Mulțumim pentru interes. Uite oferta noastră: {link}
DM_LINK=https://example.com/oferta

# Rate Limiting
DM_RATE_LIMIT=5
RATE_LIMIT_PERIOD=3600000

# Database
DATABASE_PATH=./data/leads.db
```

### 3. Obținere TikTok API Credentials

1. Mergi la [TikTok Developer Portal](https://developers.tiktok.com/)
2. Creează o aplicație nouă
3. Solicită acces la API-urile necesare:
   - Video Comments API
   - User Info API
   - Conversation/Message API (necesită aprobare specială)
4. Copiază credențialele în fișierul `.env`

## ▶️ Pornire

### Development mode

```bash
npm run dev
```

### Production mode

```bash
npm start
```

Accesează dashboard-ul la `http://localhost:3000`

## 📊 Utilizare Dashboard

### Dashboard Principal
- Vizualizează statistici în timp real
- Controlează pornirea/oprirea botului
- Monitorizează rate limiting-ul
- Vezi activitatea recentă
- Grafic cu evoluția lead-urilor

### Pagină Leads
- Listează toate lead-urile colectate
- Filtrează după status (DM trimis/nu)
- Exportă lead-urile în format CSV
- Vezi detalii despre fiecare lead

### Monitorizare Comentarii
- Vezi comentariile procesate
- Identifică keyword-urile detectate
- Status procesare comentarii

### Setări
- Configurează video ID-ul de monitorizat
- Personalizează keyword-urile
- Editează mesajul DM
- Ajustează rate limiting-ul

## 🔧 API Endpoints

### Stats
```
GET /api/stats              # Statistici generale
GET /api/stats/leads        # Statistici lead-uri
```

### Leads
```
GET /api/leads              # Listă lead-uri (paginat)
GET /api/leads/:id          # Detalii lead specific
```

### Comments
```
GET /api/comments           # Comentarii recente
```

### DM Logs
```
GET /api/dm-logs            # Log mesaje trimise
```

### Bot Control
```
GET  /api/bot/status        # Status bot
POST /api/bot/start         # Pornește bot
POST /api/bot/stop          # Oprește bot
POST /api/bot/process       # Procesează manual comentarii
```

## ⚙️ Configurare Avansată

### Keyword-uri Personlizate

În `.env`, modifică lista de keyword-uri:

```env
KEYWORDS=vrei,preț,interesat,mai multe,details,cumpăr,offer
```

### Mesaj DM Personalizat

Folosește variabilele disponibile:
- `{username}` - Numele utilizatorului
- `{link}` - Link-ul către ofertă

```env
DM_MESSAGE=Bună {username}! 👋 Am văzut că ești interesat. Check out oferta noastră: {link}
```

### Rate Limiting

Ajustează numărul de DM-uri pe oră:

```env
DM_RATE_LIMIT=5              # Maxim 5 DM-uri
RATE_LIMIT_PERIOD=3600000    # Perioada de 1 oră (ms)
```

## 🗄️ Baza de Date

Botul folosește SQLite cu următoarele tabele:

### `leads`
- Informații despre utilizatorii interesați
- Status trimitere DM
- Timestamps

### `comments`
- Istoric comentarii procesate
- Keyword-uri detectate
- Status procesare

### `dm_logs`
- Log al tuturor mesajelor trimise
- Status succes/eroare
- Timestamps

## ⚠️ Limitări și Considerații Importante

1. **API Access**: TikTok are restricții stricte pentru DM automation. Este posibil să ai nevoie de aprobare specială.

2. **Development Mode**: În modul development, DM-urile sunt simulate. Pentru producție, asigură-te că ai credențiale valide.

3. **Rate Limiting**: Respectă limitele impuse de TikTok pentru a evita suspendarea contului.

4. **Compliance**: Asigură-te că utilizarea botului respectă Termenii și Condițiile TikTok.

## 🛠️ Troubleshooting

### Bot nu pornește
- Verifică dacă VIDEO_ID este setat corect în `.env`
- Asigură-te că portul 3000 nu este folosit

### Eroare la conectarea TikTok API
- Verifică credențialele în `.env`
- Confirmă că token-ul nu a expirat
- Verifică permisiunile aplicației în TikTok Developer Portal

### DM-urile nu se trimit
- În development mode, DM-urile sunt simulate
- Pentru producție, verifică permisiunile API
- Verifică log-urile pentru erori specifice

## 📝 License

MIT

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rugăm să deschizi un issue sau pull request.

---

**Notă**: Acest proiect este creat în scopuri educaționale. Utilizarea în producție necesită respectarea termenilor TikTok și obținerea aprobărilor necesare.
