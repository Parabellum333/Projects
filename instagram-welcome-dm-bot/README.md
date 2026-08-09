# Instagram Welcome DM Bot

Un bot automatizat care trimite mesaje de bun venit noilor followeri pe Instagram, cu suport pentru A/B testing și dashboard analytics.

## Funcționalități

- ✅ **Conectare la Instagram Graph API** - Integrare completă cu API-ul Instagram
- ✅ **Detectare followeri noi** - Identifică automat followerii care nu au primit încă DM
- ✅ **DM automat personalizat** - Trimite mesaje de bun venit customizate
- ✅ **Link către ofertă** - Include link către landing page sau ofertă specială
- ✅ **Tracking în SQLite** - Salvează cine a primit deja mesaj
- ✅ **A/B Testing** - Două variante de mesaj pentru optimizare
- ✅ **Dashboard Analytics** - Statistici în timp real și rate de conversie

## Structura Proiectului

```
instagram-welcome-dm-bot/
├── src/
│   ├── app.js                 # Aplicația principală Express
│   ├── models/
│   │   └── database.js        # Model SQLite pentru date
│   ├── services/
│   │   ├── instagramService.js # Serviciu Instagram Graph API
│   │   ├── dmService.js       # Logica pentru trimitere DM
│   │   └── cronService.js     # Job-uri programate
│   ├── routes/
│   │   └── dashboard.js       # Route-uri pentru dashboard
│   └── middleware/            # Middleware custom
├── views/
│   ├── dashboard.ejs          # Pagina principală dashboard
│   ├── logs.ejs               # Istoric DM-uri
│   └── abtest.ejs             # Configurație A/B test
├── public/
│   ├── css/
│   │   └── style.css          # Stiluri dashboard
│   └── js/                    # JavaScript frontend
├── data/                      # Baza de date SQLite (auto-generată)
├── package.json
├── .env.example
└── README.md
```

## Instalare

### 1. Clone și instalare dependențe

```bash
cd instagram-welcome-dm-bot
npm install
```

### 2. Configurare variabile de mediu

Copiați `.env.example` în `.env` și completați cu datele voastre:

```bash
cp .env.example .env
```

Editați `.env`:

```env
# Instagram API Configuration
INSTAGRAM_ACCESS_TOKEN=your_instagram_access_token_here
INSTAGRAM_BUSINESS_ACCOUNT_ID=your_business_account_id_here

# App Configuration
PORT=3000
NODE_ENV=development

# Session Secret
SESSION_SECRET=your_super_secret_session_key_change_this

# Database
DATABASE_PATH=./data/instagram_bot.db

# Landing Page URL
LANDING_PAGE_URL=https://yourlandingpage.com/offer

# A/B Test Configuration (percentage for variant A, rest goes to B)
AB_TEST_RATIO=50
```

### 3. Obținerea Instagram Access Token

Pentru a folosi Instagram Graph API, aveți nevoie de:

1. **Facebook Business Account** - [business.facebook.com](https://business.facebook.com)
2. **Instagram Business Account** conectat la pagina de Facebook
3. **Access Token** cu permisiunile:
   - `instagram_basic`
   - `instagram_manage_messages`
   - `pages_read_engagement`

Pași:
1. Mergeți la [Facebook Developers](https://developers.facebook.com/)
2. Creați o aplicație nouă
3. Adăugați produsul "Instagram"
4. Generați un Access Token cu permisiunile necesare
5. Obțineți Instagram Business Account ID din Graph API Explorer

## Utilizare

### Pornire server

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Serverul va rula pe `http://localhost:3000`

### Dashboard

Accesați dashboard-ul la: `http://localhost:3000/dashboard`

Dashboard-ul include:
- **Statistici generale**: Total DM-uri, total followeri
- **Grafice A/B Test**: Comparație între variantele de mesaj
- **Activitate recentă**: Ultimele DM-uri trimise
- **Buton procesare manuală**: Trigger manual pentru procesare followeri

### Procesare Automată

Botul rulează automat la fiecare 30 de minute (configurabil în `cronService.js`):

```javascript
// Default: la fiecare 30 minute
scheduleDMJob('*/30 * * * *')
```

Puteți schimba frecvența modificând expresia cron.

## A/B Testing

Botul include două variante de mesaj predefinite:

### Variant A (Friendly & Professional)
```
👋 Bun venit! Mulțumim că ne urmărești!

Avem o ofertă specială pentru tine: [LINK]

Nu ezita să ne contactezi dacă ai întrebări!
```

### Variant B (Casual & Enthusiastic)
```
Salut! 🎉 Suntem încântați să te avem ca follower!

Check out oferta noastră exclusivă: [LINK]

Răspundem rapid la orice mesaj!
```

### Configurare Ratio A/B

În `.env`, setați `AB_TEST_RATIO`:
- `50` = 50% primesc Variant A, 50% primesc Variant B
- `70` = 70% primesc Variant A, 30% primesc Variant B
- `0` = Toți primesc Variant B
- `100` = Toți primesc Variant A

## Dashboard Features

### 1. Overview Statistics
- Total DM-uri trimise
- Total followeri în baza de date
- Distribuție pe variante A/B

### 2. Conversion Rate Tracking
- Open rate per variant
- Click rate per variant
- Grafice comparative

### 3. DM Logs
- Istoric complet al DM-urilor
- Filtrare și paginare
- Status delivery

### 4. A/B Test Configuration
- Vizualizare variante mesaj
- Statistici live performance
- Instrucțiuni modificare config

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | Dashboard principal |
| GET | `/dashboard/api/stats` | Statistici JSON |
| POST | `/dashboard/api/process-followers` | Trigger manual procesare |
| GET | `/dashboard/logs` | Istoric DM-uri |
| GET | `/dashboard/ab-test` | Configurație A/B test |
| GET | `/health` | Health check |

## Baza de Date SQLite

Tabele create automat:

### `dm_logs`
- `id` - Primary key
- `follower_id` - Instagram follower ID
- `follower_username` - Username
- `message_variant` - A sau B
- `sent_at` - Timestamp
- `opened` - Track open (viitor)
- `clicked` - Track click (viitor)

### `ab_test_stats`
- `variant` - A sau B
- `sent_count` - Number sent
- `opened_count` - Number opened
- `clicked_count` - Number clicked

### `followers`
- `follower_id` - Instagram follower ID
- `follower_username` - Username
- `followed_at` - When followed
- `dm_sent` - Boolean flag

## Personalizare Mesaje

Pentru a modifica mesajele, editați `src/services/dmService.js`:

```javascript
this.messageVariants = {
  A: `Mesajul tău customizat aici...`,
  B: `Alt mesaj customizat...`
};
```

## Rate Limiting

Instagram Graph API are limite de rate:
- ~200 requests per hour per user
- Botul include delay de 1 secundă între request-uri

## Troubleshooting

### Eroare: "Invalid Access Token"
- Verificați token-ul în `.env`
- Regenerați token-ul din Facebook Developers
- Asigurați-vă că token-ul nu a expirat

### Eroare: "Permissions Error"
- Verificați permisiunile aplicației Facebook
- Asigurați-vă că Instagram account este Business
- Reconectați Instagram la pagina Facebook

### DM-urile nu se trimit
- Verificați logs în consolă
- Asigurați-vă că followerii au DM enabled
- Instagram are restricții pentru conturi noi

## Security Best Practices

1. **Nu commit-uiți niciodată `.env`** în git
2. **Schimbați SESSION_SECRET** cu o valoare unică
3. **Folosiți HTTPS** în producție
4. **Rotiți Access Token** periodic
5. **Limitați accesul** la dashboard cu authentication

## Roadmap

- [ ] Authentication pentru dashboard
- [ ] Track click-uri pe link-uri
- [ ] Template editor în UI
- [ ] Export statistici CSV
- [ ] Notificări email pentru erori
- [ ] Suport pentru mai multe conturi Instagram
- [ ] Webhook integration pentru evenimente reale

## License

ISC

## Support

Pentru probleme sau întrebări, creați un issue în repository.

---

**Notă**: Acest bot respectă Termenii și Condițiile Instagram. Folosiți-l responsabil și nu trimiteți spam.
