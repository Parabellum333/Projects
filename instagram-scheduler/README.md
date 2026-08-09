# Instagram Scheduler 📸

Aplicație web pentru programarea automată a postărilor și poveștilor pe Instagram.

## Funcționalități

- ✅ **Conectare la Instagram Graph API** - Autentificare OAuth și gestionare token-uri
- ✅ **Programare postări feed** - Imagine + caption cu dată și oră personalizată
- ✅ **Programare povești** - Imagine + sticker-uri (locație, hashtag, mențiuni, poll)
- ✅ **Previzualizare grid** - Dashboard cu previzualizarea postărilor în stil Instagram
- ✅ **Notificări email** - Alertă prin email când postările sunt publicate
- ✅ **Istoric postări** - Jurnal complet al tuturor postărilor și poveștilor

## Tehnologii Utilizate

### Backend
- **Node.js** + **Express** - Server web
- **SQLite** (better-sqlite3) - Bază de date
- **node-cron** - Programare task-uri recurente
- **nodemailer** - Trimitere email-uri
- **bcryptjs** - Hash parole
- **multer** - Upload fișiere

### Frontend
- **EJS** - Template engine
- **CSS3** - Styling responsive
- **JavaScript Vanilla** - Interactivitate

### Integrări
- **Instagram Graph API** - Publicare conținut
- **SMTP** - Trimitere email-uri

## Instalare

### 1. Clonare repository

```bash
git clone <repository-url>
cd instagram-scheduler
```

### 2. Instalare dependențe

```bash
npm install
```

### 3. Configurare variabile de mediu

Copiați fișierul `.env.example` în `.env` și completați valorile:

```bash
cp .env.example .env
```

Editați `.env` cu următoarele valori:

```env
# Instagram Graph API
INSTAGRAM_APP_ID=your_app_id
INSTAGRAM_APP_SECRET=your_app_secret
INSTAGRAM_ACCESS_TOKEN=your_access_token
INSTAGRAM_BUSINESS_ACCOUNT_ID=your_business_account_id

# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Application Settings
PORT=3000
SESSION_SECRET=your_session_secret_key_change_this
BASE_URL=http://localhost:3000

# Database
DATABASE_PATH=./data/instagram_scheduler.db
```

### 4. Configurare Instagram App

1. Accesați [Facebook Developers](https://developers.facebook.com/)
2. Creați o aplicație nouă
3. Adăugați produsul **Instagram Graph API**
4. Configurați OAuth Redirect URI: `http://localhost:3000/auth/instagram/callback`
5. Obțineți Access Token cu scope-urile: `instagram_basic`, `instagram_content_publish`, `publish_to_instagram`

### 5. Pornire aplicație

```bash
# Development
npm run dev

# Production
npm start
```

Accesați `http://localhost:3000` în browser.

## Structura Proiectului

```
instagram-scheduler/
├── src/
│   ├── index.js              # Entry point
│   ├── models/
│   │   └── database.js       # SQLite operations
│   ├── routes/
│   │   ├── auth.js           # Authentication routes
│   │   ├── api.js            # REST API routes
│   │   └── views.js          # Page routes
│   └── services/
│       ├── instagramService.js  # Instagram API integration
│       ├── emailService.js      # Email notifications
│       └── schedulerService.js  # Cron jobs
├── views/
│   ├── home.ejs
│   ├── dashboard.ejs
│   ├── auth/
│   │   ├── login.ejs
│   │   └── register.ejs
│   ├── posts/
│   │   ├── index.ejs
│   │   └── new.ejs
│   ├── stories/
│   │   ├── index.ejs
│   │   └── new.ejs
│   ├── history.ejs
│   ├── settings.ejs
│   └── error.ejs
├── public/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
├── uploads/                    # Uploaded images
├── data/                       # SQLite database
├── .env.example
├── package.json
└── README.md
```

## Utilizare

### Înregistrare și Autentificare

1. Accesați `/auth/register` pentru a crea un cont
2. Autentificați-vă la `/auth/login`

### Conectare Instagram

1. Mergeți la **Setări**
2. Click pe **Conectează Instagram**
3. Autorizați aplicația să acceseze contul Instagram

### Programare Postare

1. Mergeți la **Postări** → **Postare Nouă**
2. Încărcați o imagine
3. Scrieți caption-ul
4. Alegeți data și ora publicării
5. Click **Programează Postarea**

### Programare Poveste

1. Mergeți la **Povești** → **Poveste Nouă**
2. Încărcați o imagine (format 9:16 recomandat)
3. Selectați sticker-uri opționale
4. Alegeți data și ora publicării
5. Click **Programează Povestea**

### Notificări Email

Veți primi email-uri automate când:
- O postare este publicată cu succes
- O poveste este publicată cu succes
- O postare eșuează la publicare
- Reminder pentru postările programate în următoarele 24h

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/posts` | Creează postare programată |
| GET | `/api/posts` | Listează postările utilizatorului |
| GET | `/api/posts/:id` | Detali postare |
| DELETE | `/api/posts/:id` | Șterge postare |
| POST | `/api/stories` | Creează poveste programată |
| GET | `/api/stories` | Listează poveștile utilizatorului |
| DELETE | `/api/stories/:id` | Șterge poveste |
| GET | `/api/dashboard/stats` | Statistici dashboard |
| GET | `/api/notifications` | Notificări utilizator |

## Securitate

- Parolele sunt hash-uite cu bcrypt
- Session-based authentication
- CSRF protection prin session tokens
- Validare input pe server
- File upload restrictions (tip și dimensiune)

## License

MIT License

## Contribuție

1. Fork proiectul
2. Creează branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push (`git push origin feature/AmazingFeature`)
5. Deschide Pull Request
