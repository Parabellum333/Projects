# Omnichannel Campaign Chat Application

Aplicație web pentru gestionarea campaniilor omnichannel prin interfață de chat, cu integrare OpenAI și conectare la platformele Google Ads, Meta Ads și TikTok Ads.

## Funcționalități

- **Chat Interface**: Interfață modernă de chat pentru comunicarea cu asistentul AI
- **Interpretare Comenzi**: Utilizează OpenAI GPT-4 pentru interpretarea comenzilor în limbaj natural
- **Acțiuni Platforme**: Execută acțiuni pe Google Ads, Meta Ads și TikTok Ads
- **Dashboard**: Vizualizare istoric comenzi și campanii active
- **WebSocket**: Actualizări în timp real pentru execuția comenzilor
- **Bază de Date SQLite**: Stocare locală pentru comenzi, campanii și mesaje

## Structura Proiectului

```
omnichannel-chat/
├── app.js                 # Entry point al aplicației
├── package.json          # Dependențe Node.js
├── .env.example          # Exemplu configurare variabile de mediu
├── database/
│   └── init.js          # Inițializare bază de date SQLite
├── routes/
│   └── index.js         # Definire rute HTTP
├── services/
│   ├── openaiService.js      # Integrare OpenAI API
│   ├── googleAdsService.js   # Integrare Google Ads API
│   ├── metaAdsService.js     # Integrare Meta Ads API
│   ├── tiktokAdsService.js   # Integrare TikTok Ads API
│   ├── campaignService.js    # Logică business campanii
│   └── websocketService.js   # Server WebSocket
├── views/
│   ├── chat.ejs         # Interfață chat
│   └── dashboard.ejs    # Dashboard campanii
└── public/
    ├── css/
    │   └── style.css    # Stiluri CSS
    └── js/
        └── chat.js      # JavaScript frontend
```

## Instalare

### 1. Clone și instalare dependențe

```bash
cd omnichannel-chat
npm install
```

### 2. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env` și completați cu cheile API:

```bash
cp .env.example .env
```

Editați `.env` cu următoarele valori:

```env
# OpenAI API Configuration
OPENAI_API_KEY=sk-your-openai-api-key

# Google Ads API Configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_DEVELOPER_TOKEN=your-developer-token
GOOGLE_REFRESH_TOKEN=your-refresh-token
GOOGLE_CUSTOMER_ID=your-customer-id

# Meta Ads API Configuration
META_ACCESS_TOKEN=your-meta-access-token
META_AD_ACCOUNT_ID=your-ad-account-id

# TikTok Ads API Configuration
TIKTOK_ACCESS_TOKEN=your-tiktok-access-token
TIKTOK_ADVERTISER_ID=your-advertiser-id

# Server Configuration
PORT=3000
SESSION_SECRET=your-session-secret

# Database
DATABASE_PATH=./database/omnichannel.db
```

### 3. Pornire aplicație

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Aplicația va fi disponibilă la `http://localhost:3000`

## Utilizare

### Exemple de Comenzi în Chat

1. **Creare Campanie Google Ads:**
   ```
   Creează o campanie Google Ads cu bugetul de 5000 RON pentru produsele noastre noi
   ```

2. **Actualizare Buget Meta Ads:**
   ```
   Actualizează bugetul campaniei Facebook la 3000 RON
   ```

3. **Pauză Campanie TikTok:**
   ```
   Pune pe pauză campania TikTok #summer2024
   ```

4. **Obținere Analitici:**
   ```
   Arată-mi analiticile pentru campania Google din ultima săptămână
   ```

5. **Comandă Generală:**
   ```
   Ce campanii active avem în acest moment?
   ```

## API Endpoints

### REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Dashboard principal |
| GET | `/chat` | Interfață chat |
| POST | `/chat/send` | Trimite mesaj chat |
| GET | `/api/commands` | Istoric comenzi |
| GET | `/api/campaigns` | Listă campanii |
| POST | `/api/campaigns` | Creare campanie nouă |
| GET | `/health` | Health check |

### WebSocket

Conectați-vă la `ws://localhost:3000` pentru actualizări în timp real:

```javascript
const ws = new WebSocket('ws://localhost:3000');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Update:', data);
};
```

## Integrare Platforme Advertising

### Google Ads API

Pentru integrare completă:
1. Creați un proiect în [Google Cloud Console](https://console.cloud.google.com/)
2. Activați Google Ads API
3. Obțineți credențiale OAuth 2.0
4. Configurați token-ul de dezvoltator Google Ads

### Meta Ads API

Pentru integrare completă:
1. Creați o aplicație în [Meta for Developers](https://developers.facebook.com/)
2. Obțineți access token cu permisiuni `ads_management`
3. Configurați ID-ul contului de advertising

### TikTok Ads API

Pentru integrare completă:
1. Creați o aplicație în [TikTok Marketing Partners](https://partners.tiktok.com/)
2. Obțineți access token
3. Configurați advertiser ID

## Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

- **commands**: Istoric comenzi procesate
- **campaigns**: Campanii create
- **chat_messages**: Mesaje din chat

Fișierul bazei de date este stocat în `./database/omnichannel.db`

## Tehnologii Folosite

- **Backend:** Node.js + Express
- **Frontend:** EJS + CSS Vanilla
- **Real-time:** WebSocket (ws library)
- **Database:** SQLite3
- **AI:** OpenAI GPT-4
- **APIs:** Google Ads, Meta Ads, TikTok Ads

## Securitate

⚠️ **Important pentru producție:**

1. Schimbați `SESSION_SECRET` cu o valoare unică
2. Folosiți HTTPS pentru toate conexiunile
3. Nu commit-uiți niciodată fișierul `.env`
4. Implementați autentificare pentru accesul la dashboard
5. Rate limiting pentru API endpoints

## Dezvoltare

### Adăugare Acțiuni Noi

1. Extindeți serviciile platformelor în `services/*AdsService.js`
2. Actualizați switch-ul din `services/campaignService.js`
3. Adăugați training examples pentru OpenAI

### Testare Locală

Fără chei API reale, aplicația va funcționa în mod simulat, generând răspunsuri mock pentru demonstrație.

## License

MIT

## Support

Pentru întrebări sau probleme, creați un issue în repository.
