# TikTok Scheduler - Aplicație Web pentru Programare și Analiză TikTok

O aplicație web completă pentru programarea postărilor TikTok și analiza performanței acestora.

## 🎯 Funcționalități

- **Conectare TikTok API** - OAuth 2.0 pentru autentificare securizată
- **Programare Postări** - Încarcă video, scrie descrierea și programează publicarea automată
- **Previzualizare** - Vezi cum va arăta postarea înainte de publicare
- **Dashboard KPI** - Vizualizări, engagement rate, creștere followeri în timp real
- **Rapoarte Automate** - Generează rapoarte săptămânale/lunare în format PDF
- **Export Date** - Descarcă analytics și postări în format CSV
- **Notificări Email** - Primește notificări pentru postările programate și publicate

## 🛠️ Tehnologii Utilizate

### Backend
- **Node.js** + **Express** - Server web
- **SQLite** (better-sqlite3) - Baza de date
- **Passport.js** - Autentificare OAuth 2.0
- **node-cron** - Task-uri programate
- **nodemailer** - Trimitere emailuri
- **pdfkit** - Generare rapoarte PDF
- **multer** - Upload fișiere video

### Frontend
- **EJS** - Template engine
- **CSS3** - Styling modern cu variabile CSS
- **JavaScript Vanilla** - Interactivitate

## 📁 Structura Proiectului

```
tiktok-scheduler/
├── backend/
│   ├── models/
│   │   └── database.js          # Configurare SQLite
│   ├── routes/
│   │   ├── index.js             # Rute principale + OAuth
│   │   ├── dashboard.js         # Dashboard & analytics
│   │   ├── posts.js             # Programare postări
│   │   ├── reports.js           # Rapoarte PDF
│   │   └── export.js            # Export CSV
│   ├── services/
│   │   ├── userService.js       # Logică utilizatori
│   │   ├── tiktokService.js     # Integrare TikTok API
│   │   ├── postService.js       # Logică postări
│   │   ├── emailService.js      # Serviciu email
│   │   ├── reportService.js     # Generare rapoarte
│   │   └── scheduler.js         # Task-uri cron
│   ├── middleware/
│   │   └── passport.js          # Configurare OAuth
│   └── server.js                # Entry point
├── views/
│   ├── layouts/
│   │   └── main.ejs
│   ├── pages/
│   │   ├── index.ejs            # Landing page
│   │   ├── dashboard.ejs        # Dashboard principal
│   │   ├── schedule.ejs         # Programare postări
│   │   ├── reports.ejs          # Rapoarte
│   │   ├── export.ejs           # Export date
│   │   └── error.ejs            # Pagină eroare
│   └── partials/
│       └── header.ejs           # Navigație
├── public/
│   ├── css/
│   │   └── style.css            # Stiluri globale
│   └── js/
│       └── app.js               # JavaScript frontend
├── data/                        # Database și upload-uri
├── package.json
├── .env.example
└── README.md
```

## 🚀 Instalare și Configurare

### 1. Clonează repository-ul

```bash
cd tiktok-scheduler
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază `.env.example` în `.env` și completează cu datele tale:

```bash
cp .env.example .env
```

Editează `.env`:

```env
# TikTok API Configuration (obține de la https://developers.tiktok.com/)
TIKTOK_CLIENT_ID=your_client_id
TIKTOK_CLIENT_SECRET=your_client_secret
TIKTOK_REDIRECT_URI=http://localhost:3000/auth/tiktok/callback

# Session Configuration
SESSION_SECRET=your_secure_random_secret_key

# Email Configuration (pentru notificări)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

# Application Configuration
APP_URL=http://localhost:3000
NODE_ENV=development

# Database Path
DATABASE_PATH=./data/tiktok_scheduler.db
```

### 4. Obține credențiale TikTok API

1. Mergi la [TikTok for Developers](https://developers.tiktok.com/)
2. Creează o aplicație nouă
3. Configurează redirect URI: `http://localhost:3000/auth/tiktok/callback`
4. Copiază Client ID și Client Secret în `.env`

### 5. Configurează Gmail pentru notificări (opțional)

Pentru a trimite emailuri:

1. Activează 2FA în contul tău Google
2. Generează un App Password: https://myaccount.google.com/apppasswords
3. Folosește App Password în `.env`

### 6. Pornește aplicația

```bash
# Development mode (cu auto-reload)
npm run dev

# Production mode
npm start
```

Aplicația va fi disponibilă la: http://localhost:3000

## 📊 Utilizare

### Conectare
1. Deschide aplicația în browser
2. Click pe "Conectează-te cu TikTok"
3. Autorizează aplicația în fereastra TikTok

### Programare Postare
1. Mergi la secțiunea "Programare"
2. Încarcă un video (MP4, MOV, AVI, MKV)
3. Scrie descrierea (max 2200 caractere)
4. Adaugă hashtag-uri
5. Selectează data și ora publicării
6. Previzualizează postarea
7. Click pe "Programează Postarea"

### Dashboard
- Vizualizează KPI-uri: vizualizări, like-uri, comentarii, engagement rate
- Grafic cu evoluția vizualizărilor (7 zile)
- Lista postărilor recente cu status
- Acțiuni rapide: publicare imediată, ștergere

### Rapoarte
- Generează rapoarte săptămânale sau lunare în PDF
- Trimite rapoarte pe email
- Istoric rapoarte generate

### Export
- Descarcă analytics în CSV
- Exportă toate postările în CSV

## 🔧 Task-uri Automate (Cron Jobs)

Aplicația rulează automat următoarele task-uri:

| Task | Frecvență | Descriere |
|------|-----------|-----------|
| Publicare postări | La fiecare minut | Verifică și publică postările programate |
| Notificări | La fiecare 5 minute | Trimite notificări pending |
| Raport săptămânal | Luni, 9:00 | Trimite rapoarte săptămânale pe email |
| Raport lunar | Ziua 1, 10:00 | Trimite rapoarte lunare pe email |
| Refresh token | La fiecare oră | Reînnoiește token-uri expirate |

## 📝 API Endpoints

### Auth
- `GET /auth/tiktok` - Inițiază OAuth flow
- `GET /auth/tiktok/callback` - Callback OAuth
- `GET /logout` - Deconectare

### Dashboard
- `GET /dashboard` - Pagina dashboard
- `GET /dashboard/api/analytics` - Date analytics pentru grafice

### Posts
- `GET /posts` - Lista postări
- `POST /posts` - Creează postare programată
- `POST /posts/preview` - Previzualizare postare
- `DELETE /posts/:id` - Șterge postare
- `POST /posts/:id/publish` - Publică imediat

### Reports
- `GET /reports` - Pagina rapoarte
- `POST /reports/weekly` - Generează raport săptămânal
- `POST /reports/monthly` - Generează raport lunar
- `GET /reports/download/:id` - Descarcă raport PDF
- `POST /reports/email/weekly` - Trimite raport pe email
- `POST /reports/email/monthly` - Trimite raport lunar

### Export
- `GET /export` - Pagina export
- `GET /export/analytics.csv` - Export analytics
- `GET /export/posts.csv` - Export postări

## 🔐 Securitate

- Token-uri criptate în baza de date
- Session management securizat
- CSRF protection prin express-session
- Validare input pe server
- Fișiere video scanate (extensie permisă)

## 📱 Responsive Design

Aplicația este optimizată pentru:
- Desktop (1200px+)
- Tablet (768px - 1199px)
- Mobile (< 768px)

## 🐛 Troubleshooting

### Eroare la conectarea TikTok
- Verifică dacă ai configurat corect redirect URI în TikTok Developer Portal
- Asigură-te că aplicația ta este aprobată pentru scope-urile necesare

### Email-urile nu se trimit
- Verifică credențialele SMTP în `.env`
- Pentru Gmail, folosește App Password, nu parola normală
- Verifică logs pentru erori detaliate

### Postările nu se publică automat
- Asigură-te că serverul rulează continuu
- Verifică logs pentru erori la upload
- Confirmă că token-ul TikTok nu a expirat

## 📄 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 👨‍💻 Contribuții

Contribuțiile sunt binevenite! Te rog să:
1. Fork repository-ul
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Support

Pentru suport tehnic sau întrebări, deschide un issue în repository.

---

**Notă:** Această aplicație este destinată utilizării personale și necesită aprobare TikTok pentru funcționalități complete în producție.
