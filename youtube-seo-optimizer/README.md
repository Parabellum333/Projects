# YouTube SEO Optimizer

O aplicație web completă pentru optimizarea SEO a videoclipurilor YouTube folosind inteligența artificială.

## 🎯 Funcționalități

- **Extragere date video**: Introduceți un URL de YouTube și extrageți automat titlul, descrierea și tag-urile existente
- **Optimizare AI**: Generează 3 variante de titlu, 2 variante de descriere și 20+ tag-uri sugerate folosind OpenAI
- **Analiză competitori**: Identifică și analizează top 3 videoclipuri similare din nișa ta
- **Istoric căutări**: Salvează automat toate căutările în baza de date SQLite
- **Dashboard Admin**: Statistici detaliate despre utilizatori, căutări și optimizări
- **Autentificare OAuth 2.0**: Login securizat prin Google/YouTube

## 📋 Cerințe

- Node.js (v16 sau mai recent)
- npm sau yarn
- Cont Google Cloud Console (pentru YouTube API)
- Cont OpenAI (pentru API key)

## 🚀 Instalare

### 1. Clonează repository-ul

```bash
cd youtube-seo-optimizer
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și completează valorile:

```bash
cp .env.example .env
```

Editează `.env` cu următoarele valori:

```env
# YouTube API Configuration
YOUTUBE_API_KEY=your_youtube_api_key_here
YOUTUBE_CLIENT_ID=your_youtube_client_id_here
YOUTUBE_CLIENT_SECRET=your_youtube_client_secret_here
YOUTUBE_REDIRECT_URI=http://localhost:3000/auth/youtube/callback

# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Session Configuration
SESSION_SECRET=your_session_secret_here_change_this_in_production

# Application Configuration
PORT=3000
NODE_ENV=development
```

### 4. Obține cheile API

#### YouTube API

1. Accesează [Google Cloud Console](https://console.cloud.google.com/)
2. Creează un proiect nou
3. Activează **YouTube Data API v3**
4. Mergi la **Credentials** → **Create Credentials** → **OAuth client ID**
5. Configurează ecranul de consent OAuth
6. Creează credential de tip **Web application**
7. Adaugă URI de redirect: `http://localhost:3000/auth/youtube/callback`
8. Copiază **Client ID** și **Client Secret** în `.env`
9. Pentru API Key: **Create Credentials** → **API Key** și copiază-l în `.env`

#### OpenAI API

1. Accesează [OpenAI Platform](https://platform.openai.com/)
2. Loghează-te sau creează un cont
3. Mergi la **API Keys**
4. Creează o cheie nouă și copiaz-o în `.env`

### 5. Pornește aplicația

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Aplicația va fi disponibilă la: **http://localhost:3000**

## 📁 Structura Proiectului

```
youtube-seo-optimizer/
├── app.js                 # Fișier principal Express
├── package.json           # Dependențe și scripturi
├── .env.example          # Template variabile de mediu
├── database.sqlite       # Baza de date SQLite (generată automat)
│
├── models/
│   └── database.js       # Configurare și inițializare DB
│
├── routes/
│   ├── auth.js           # Rute autentificare OAuth
│   ├── video.js          # Rute optimizare video
│   └── admin.js          # Rute dashboard admin
│
├── views/
│   ├── pages/
│   │   ├── index.ejs             # Pagina principală
│   │   ├── error.ejs             # Pagină eroare
│   │   └── admin/
│   │       ├── dashboard.ejs     # Dashboard admin
│   │       ├── users.ejs         # Lista utilizatori
│   │       ├── history.ejs       # Istoric căutări
│   │       └── optimizations.ejs # Istoric optimizări
│   └── layout.ejs        # Layout principal
│
├── public/
│   ├── css/
│   │   └── style.css     # Stiluri CSS
│   └── js/
│       └── main.js       # JavaScript frontend
│
└── middleware/           # Middleware custom (opțional)
```

## 🔧 Utilizare

### Pentru utilizatori obișnuiți:

1. Deschide aplicația la `http://localhost:3000`
2. (Opțional) Autentifică-te cu Google pentru funcționalități complete
3. Introdu URL-ul unui videoclip YouTube
4. Apasă pe **Optimize Video**
5. Vizualizează rezultatele:
   - 3 titluri optimizate
   - 2 descrieri optimizate
   - 20+ tag-uri sugerate
   - Analiza a 3 competitori

### Pentru administratori:

1. Autentifică-te cu Google
2. Accesează `/admin/dashboard`
3. Vizualizează:
   - Statistici generale (căutări, utilizatori, optimizări)
   - Istoric căutări recente
   - Link-uri rapide către secțiuni administrative

## 🗄️ Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

- **search_history**: Istoricul căutărilor utilizatorilor
- **optimizations**: Rezultatele optimizărilor generate
- **users**: Utilizatorii autentificați prin OAuth
- **admin_stats**: Statistici pentru dashboard

Baza de date este creată automat la prima rulare în fișierul `database.sqlite`.

## 🔐 Securitate

- Autentificare OAuth 2.0 prin Google
- Sesuni securizate cu express-session
- Validare input utilizator
- Protection împotriva XSS (escape HTML în frontend)

## 🛠️ Tehnologii Folosite

| Componentă | Tehnologie |
|------------|-----------|
| Backend | Node.js + Express |
| Frontend | EJS + CSS Vanilla |
| Bază de date | SQLite (better-sqlite3) |
| AI | OpenAI GPT-4o-mini |
| YouTube API | googleapis |
| Auth | Passport.js + OAuth 2.0 |

## 📝 Note Importante

1. **Rate Limits**: 
   - YouTube API are un quota limit (10,000 units/zi gratuit)
   - OpenAI API are costuri asociate utilizării

2. **Production Deployment**:
   - Schimbă `SESSION_SECRET` cu o valoare unică
   - Setează `NODE_ENV=production`
   - Folosește HTTPS
   - Configurează domain-uri valide în Google Cloud Console

3. **Costuri Estimate**:
   - YouTube API: Gratuit până la 10,000 requests/zi
   - OpenAI API: ~$0.01-0.02 per optimizare (GPT-4o-mini)

## 🤝 Contribuție

1. Fork the project
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📄 License

Distribuit sub licența MIT.

## 👤 Autor

Generat ca aplicație demo pentru optimizare SEO YouTube.

## 🆘 Support

Pentru probleme sau întrebări:
1. Verifică fișierul `.env` să fie corect configurat
2. Asigură-te că toate cheile API sunt valide
3. Verifică console.log pentru erori specifice

---

**Enjoy optimizing your YouTube videos! 🎬🚀**
