# Instagram Lead Bot 🤖

Un bot care transformă comentariile de pe Instagram în lead-uri calificate prin automatizarea procesului de monitorizare, filtrare și contactare a utilizatorilor interesați.

## Funcționalități ✨

- **Monitorizare automată** a comentariilor la o postare specifică
- **Filtrare inteligentă** după keyword-uri personalizate
- **Răspuns automat** prin DM cu oferta ta
- **Stocare lead-uri** în baza de date SQLite
- **Export CSV** pentru analiză suplimentară
- **Dashboard interactiv** cu statistici în timp real
- **Management keywords** din interfață
- **Template-uri DM** personalizabile

## Structura Proiectului 📁

```
instagram-lead-bot/
├── backend/
│   ├── models/
│   │   └── database.js          # Configurare SQLite
│   ├── routes/
│   │   ├── leads.js             # API lead-uri
│   │   ├── bot.js               # API control bot
│   │   ├── keywords.js          # API keywords
│   │   └── templates.js         # API template DM
│   ├── services/
│   │   ├── instagramService.js  # Integrare Instagram API
│   │   ├── leadService.js       # Logică lead-uri
│   │   └── botService.js        # Logică bot
│   └── server.js                # Server Express
├── public/
│   ├── css/
│   │   └── styles.css           # Stiluri dashboard
│   ├── js/
│   │   └── app.js               # Frontend dashboard
│   └── index.html               # Interfață dashboard
├── data/                        # Baza de date SQLite
├── .env.example                 # Variabile de mediu
├── package.json
└── README.md
```

## Cerințe 🔧

- Node.js >= 16.x
- npm sau yarn
- Cont Instagram Business
- Instagram Graph API Access Token

## Instalare 🚀

1. **Clonează repository-ul:**
```bash
cd instagram-lead-bot
```

2. **Instalează dependențele:**
```bash
npm install
```

3. **Configurează variabilele de mediu:**
```bash
cp .env.example .env
```

4. **Editează `.env` cu datele tale:**
```env
INSTAGRAM_ACCESS_TOKEN=your_access_token
INSTAGRAM_BUSINESS_ACCOUNT_ID=your_business_account_id
INSTAGRAM_POST_ID=post_id_to_monitor
KEYWORDS=interested,price,details,more info
PORT=3000
DATABASE_PATH=./data/leads.db
```

## Obținerea Instagram Access Token 🔑

1. Mergi la [Facebook Developers](https://developers.facebook.com/)
2. Creează o aplicație nouă
3. Adaugă produsul "Instagram Graph API"
4. Generează un token cu permisiunile:
   - `instagram_basic`
   - `pages_read_engagement`
   - `pages_manage_messages`
   - `instagram_manage_messages`

5. Obține Instagram Business Account ID de la Graph Explorer

## Utilizare 💻

### Pornire server

```bash
# Development
npm run dev

# Production
npm start
```

Serverul va porni la `http://localhost:3000`

### Dashboard

Accesează `http://localhost:3000` pentru a deschide dashboard-ul unde poți:

- **Overview**: Vezi statistici generale și grafice
- **Lead-uri**: Gestionează lead-urile colectate
- **Keywords**: Adaugă/șterge keyword-uri pentru filtrare
- **Control Bot**: Pornește/oprește botul manual
- **Template DM**: Configurează mesajele automate

### API Endpoints

#### Leads
- `GET /api/leads` - Listează toate lead-urile
- `GET /api/leads/statistics` - Statistici lead-uri
- `GET /api/leads/export/csv` - Export CSV
- `PUT /api/leads/:id/status` - Update status lead

#### Bot Control
- `GET /api/bot/status` - Status bot
- `POST /api/bot/start` - Pornește botul
- `POST /api/bot/stop` - Oprește botul
- `POST /api/bot/check-now` - Verifică comentarii acum
- `GET /api/bot/logs` - Log-uri bot

#### Keywords
- `GET /api/keywords` - Listează keywords
- `POST /api/keywords` - Adaugă keyword
- `DELETE /api/keywords/:keyword` - Șterge keyword

#### Templates
- `GET /api/templates` - Listează template-uri DM
- `PUT /api/templates/:id` - Update template

## Cum Funcționează ⚙️

1. **Monitorizare**: Botul verifică periodic comentariile la postarea specificată
2. **Filtrare**: Comentariile sunt analizate pentru keyword-uri configurate
3. **Salvare**: Lead-urile potențiale sunt salvate în SQLite
4. **Contactare**: DM automat este trimis utilizatorului
5. **Tracking**: Toate acțiunile sunt logate și disponibile în dashboard

## Personalizare Template DM 📝

În dashboard, secțiunea "Template DM", poți personaliza mesajul folosind placeholder-e:

- `{username}` - Numele utilizatorului
- `{link}` - Link către oferta ta (configurat în `.env`)

Exemplu:
```
Hi {username}! 👋 Thanks for your interest! 
Visit {link} for more details or reply with your email.
```

## Export CSV 📊

Poți exporta toate lead-urile în format CSV direct din dashboard sau prin API:

```bash
curl http://localhost:3000/api/leads/export/csv -o leads.csv
```

## Security 🔒

- Rate limiting pe API (100 requests/15min)
- Helmet.js pentru headers de securitate
- CORS configurat corespunzător

## Troubleshooting 🔍

### Bot-ul nu primește comentarii
- Verifică dacă Post ID este corect
- Asigură-te că Access Token are permisiunile necesare
- Verifică dacă contul Instagram este Business

### DM-urile nu se trimit
- Verifică permisiunea `instagram_manage_messages`
- Utilizatorul trebuie să fi interacționat anterior cu pagina ta

### Eroare de conexiune API
- Verifică dacă Access Token nu a expirat
- Regenerează token-ul din Facebook Developers

## License 📄

MIT License

## Support 💬

Pentru întrebări sau probleme, deschide un issue în repository.

---

Creat cu ❤️ pentru automatizarea lead generation pe Instagram
