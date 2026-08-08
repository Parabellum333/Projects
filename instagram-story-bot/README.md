# Instagram Story Bot 📸

Un bot automatizat pentru Instagram care răspunde la mențiunile și răspunsurile din povești (stories).

## Funcționalități

- ✅ Conectare la Instagram Graph API
- ✅ Monitorizare mențiuni din povești (story mentions)
- ✅ Monitorizare răspunsuri la povești (story replies)
- ✅ Răspunsuri automate personalizate
- ✅ Salvare interacțiuni în SQLite
- ✅ Dashboard cu statistici în timp real
- ✅ API REST pentru integrări
- ✅ Webhook support pentru notificări în timp real

## Structura Proiectului

```
instagram-story-bot/
├── src/
│   ├── index.js              # Entry point al aplicației
│   ├── services/
│   │   ├── database.js       # Serviciu SQLite
│   │   ├── instagram.js      # Instagram Graph API
│   │   └── bot.js            # Logică bot auto-răspuns
│   ├── routes/
│   │   ├── api.js            # API endpoints
│   │   ├── dashboard.js      # Pagini dashboard
│   │   └── webhook.js        # Webhook handler
│   └── middleware/
├── views/                    # Template-uri EJS
│   ├── dashboard.ejs
│   ├── interactions.ejs
│   ├── settings.ejs
│   └── stats.ejs
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── dashboard.js
│   │   └── settings.js
│   └── api-docs.html
├── database/                 # SQLite database
├── package.json
├── .env.example
└── README.md
```

## Instalare

### 1. Clone și instalare dependențe

```bash
cd instagram-story-bot
npm install
```

### 2. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env` și completați cu datele dumneavoastră:

```bash
cp .env.example .env
```

Editați `.env`:

```env
# Instagram Graph API Configuration
INSTAGRAM_ACCESS_TOKEN=your_access_token_here
INSTAGRAM_BUSINESS_ACCOUNT_ID=your_business_account_id
WEBHOOK_VERIFY_TOKEN=your_verify_token_here
PORT=3000

# Database
DATABASE_PATH=./database/instagram_bot.db

# Bot Settings
AUTO_RESPONSE_ENABLED=true
DEFAULT_RESPONSE_MESSAGE="Thanks for mentioning us in your story, {username}! We appreciate your support! 🎉"
```

### 3. Obținerea token-ului Instagram Graph API

1. Mergeți la [Facebook Developers](https://developers.facebook.com/)
2. Creați o aplicație nouă
3. Adăugați produsul "Instagram Graph API"
4. Generați un Access Token cu permisiunile:
   - `instagram_basic`
   - `instagram_manage_messages`
   - `pages_read_engagement`
5. Obțineți Instagram Business Account ID

### 4. Configurare Webhook (opțional, pentru notificări în timp real)

1. În Facebook Developer Dashboard, mergeți la App Settings > Webhooks
2. Adăugați callback URL: `https://your-domain.com/webhook`
3. Setați Verify Token (același ca în `.env`)
4. Subscribe la fields: `stories`, `messages`

## Utilizare

### Pornire server

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Serverul va porni pe `http://localhost:3000`

### Dashboard

Accesați `http://localhost:3000` pentru a vedea:
- Statistici generale
- Interacțiuni recente
- Controale bot (start/stop/check)
- Setări

### API Endpoints

| Method | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/api/stats` | Statistici generale |
| GET | `/api/stats/daily?days=7` | Statistici zilnice |
| GET | `/api/interactions?limit=50&offset=0` | Lista interacțiuni |
| GET | `/api/settings` | Setări bot |
| PUT | `/api/settings/:key` | Update setare |
| POST | `/api/bot/check` | Verificare manuală |
| POST | `/api/bot/start` | Pornește auto-răspuns |
| POST | `/api/bot/stop` | Oprește auto-răspuns |
| GET | `/webhook` | Verificare webhook |
| POST | `/webhook` | Notificări Instagram |

Vezi documentația completă la: `http://localhost:3000/api-docs`

## Personalizare Mesaje

În dashboard, la secțiunea Settings, puteți personaliza mesajul de răspuns folosind placeholder-ul `{username}`:

Exemple:
- `"Salut {username}! Mulțumim că ne-ai menționat! 🎉"`
- `"Hey {username}, apreciem suportul tău! ❤️"`
- `"Thanks {username}! Check out our latest offers! 🛍️"`

## Baza de Date

Botul folosește SQLite pentru a stoca:
- Toate interacțiunile (mențiuni și răspunsuri)
- Statistici zilnice
- Setări bot

Fișierul database: `./database/instagram_bot.db`

### Tabele

**interactions**
- id, instagram_user_id, username, interaction_type
- story_id, message, response_sent, response_message
- created_at, processed_at

**daily_stats**
- id, date, total_interactions, mentions, replies
- responses_sent, updated_at

**settings**
- key, value, updated_at

## Tehnologii Folosite

- **Backend:** Node.js + Express
- **Bază de date:** SQLite (better-sqlite3)
- **Template engine:** EJS
- **API:** Instagram Graph API v18.0
- **HTTP Client:** Axios

## Securitate

⚠️ **Important:** 
- Nu commit-uiți niciodată fișierul `.env` în Git
- Folosiți HTTPS în producție
- Protejați endpoint-urile API cu autentificare dacă e necesar
- Rotiți token-urile periodic

## Troubleshooting

### Eroare: "Invalid Access Token"
- Verificați dacă token-ul este expirat
- Regenerați token-ul din Facebook Developer Dashboard

### Eroare: "Webhook verification failed"
- Asigurați-vă că WEBHOOK_VERIFY_TOKEN din `.env` corespunde cu cel din Facebook
- Serverul trebuie să fie accesibil public (folosiți ngrok pentru development)

### Bot-ul nu răspunde
- Verificați dacă AUTO_RESPONSE_ENABLED este 'true'
- Verificați permisiunile token-ului Instagram
- Consultați log-urile serverului

## License

MIT

## Contribuție

Contribuțiile sunt binevenite! Vă rugăm să creați un pull request sau să deschideți un issue pentru sugestii.

---

Dezvoltat cu ❤️ pentru automatizarea interacțiunilor Instagram
