# Bookmark Organizer Pro

O extensie Chrome completă pentru organizarea și sincronizarea bookmark-urilor între dispozitive, cu foldere inteligente, etichete și căutare rapidă.

## 🚀 Funcționalități

### Extensie Chrome
- **Sincronizare între dispozitive**: Păstrează bookmark-urile sincronizate pe toate dispozitivele tale
- **Foldere inteligente**: Organizare automată a bookmark-urilor pe baza subiectului și datei
- **Căutare rapidă**: Găsește instantaneu orice bookmark după titlu, URL sau etichete
- **Etichetare (Tagging)**: Adaugă etichete personalizate pentru o organizare mai bună
- **Statistici în timp real**: Vezi numărul de bookmark-uri și etichete
- **Setări personalizabile**: Activează/dezactivează funcționalități după preferințe

### Backend
- **API RESTful**: Interfață completă pentru gestionarea bookmark-urilor
- **Bază de date SQLite**: Stocare locală eficientă și rapidă
- **Istoric sincronizări**: Urmărește toate operațiunile de sincronizare
- **Suport multi-utilizator**: Fiecare utilizator are datele separate

## 📁 Structura Proiectului

```
bookmark-organizer/
├── extension/                    # Extensia Chrome
│   ├── manifest.json            # Configurație extensie (Manifest V3)
│   ├── icons/                   # Iconițe pentru extensie
│   ├── scripts/
│   │   └── background.js        # Service worker pentru logică backend
│   └── popup/
│       ├── popup.html           # Interfața principală
│       └── popup.js             # Logică interfață
│
└── backend/                      # Server Node.js
    ├── server.js                # Server principal Express
    ├── package.json             # Dependințe Node.js
    ├── .env.example             # Exemplu variabile de mediu
    ├── db/
    │   └── init.js              # Inițializare bază de date
    ├── routes/
    │   └── bookmarks.js         # Rute API pentru bookmark-uri
    └── services/
        └── bookmarkService.js   # Logică de business
```

## 🛠️ Instalare

### 1. Clonare sau descărcare
```bash
cd bookmark-organizer
```

### 2. Configurare Backend

```bash
cd backend

# Copiază fișierul de exemplu pentru variabilele de mediu
cp .env.example .env

# Instalează dependințele
npm install

# Inițializează baza de date
npm run init-db

# Pornește serverul
npm start
```

Serverul va rula pe `http://localhost:3000`

### 3. Instalare Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `extension/`
5. Extensia va apărea în lista de extensii

## 📖 Utilizare

### Sincronizare Manuală
1. Click pe iconița extensiei în browser
2. Apasă butonul **🔄 Sincronizează acum**

### Organizare Inteligentă
1. Click pe **📁 Organizează inteligent**
2. Extensia va crea automat foldere pe categorii:
   - Social Media
   - Știri
   - Shopping
   - Video
   - Muzică
   - Dezvoltare
   - Documente
   - Foldere lunare pentru organizare după dată

### Căutare Bookmark-uri
1. Tastează în câmpul de căutare
2. Rezultatele apar instantaneu (minim 2 caractere)

### Adăugare Etichete
1. În lista de bookmark-uri, găsește câmpul "+ Adaugă etichetă"
2. Tastează numele etichetei și apasă Enter
3. Eticheta va fi salvată și sincronizată

### Setări
Click pe **⚙️ Setări** pentru a configura:
- **Sincronizare automată**: Activează sincronizarea periodică (la 5 minute)
- **Foldere inteligente**: Permite crearea automată de foldere
- **Organizare automată**: Organizează bookmark-urile automat

## 🔌 API Endpoints

| Metodă | Endpoint | Descriere |
|--------|----------|-----------|
| GET | `/api/health` | Health check |
| POST | `/api/bookmarks/sync` | Sincronizează bookmark-uri |
| GET | `/api/bookmarks/:userId` | Obține toate bookmark-urile |
| GET | `/api/bookmarks/:userId/search?q=query` | Caută bookmark-uri |
| POST | `/api/bookmarks/tags` | Adaugă etichetă |
| DELETE | `/api/bookmarks/tags` | Elimină etichetă |
| GET | `/api/bookmarks/:userId/tags` | Listă etichete |
| POST | `/api/bookmarks/smart-folders` | Creează folder inteligent |
| GET | `/api/bookmarks/:userId/smart-folders` | Listează foldere inteligente |
| GET | `/api/bookmarks/:userId/stats` | Statistici utilizator |

## 🔧 Variabile de Mediu

Copiază `.env.example` în `.env` și configurează:

```env
PORT=3000
NODE_ENV=development
DB_PATH=./db/bookmarks.db
```

## 📝 Tehnologii Folosite

### Extensie
- **Manifest V3** - Ultima versiune Chrome Extensions
- **Chrome Bookmarks API** - Gestionare bookmark-uri native
- **Chrome Storage API** - Stocare locală
- **HTML/CSS/JavaScript** - Interfață modernă

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **SQLite (better-sqlite3)** - Bază de date
- **CORS** - Suport cross-origin

## 🔐 Confidențialitate

- Datele sunt stocate local în baza de date SQLite
- Sincronizarea se face doar când este activată manual sau automat
- Nu se colectează date personale fără consimțământ
- Fiecare utilizator are un ID unic generat local

## 🐛 Depanare

### Extensia nu apare în Chrome
- Verifică dacă Developer mode este activat
- Reîncarcă extensia din `chrome://extensions/`

### Sincronizarea eșuează
- Asigură-te că backend-ul rulează pe portul 3000
- Verifică consolele pentru erori (F12 → Console)

### Eroare la inițializarea bazei de date
- Șterge fișierul `bookmarks.db` și rulează din nou `npm run init-db`
- Verifică permisiunile pe folderul `db/`

## 📄 Licență

MIT License - liber de utilizat și modificat.

## 👨‍💻 Contribuții

Contribuțiile sunt bine venite! Te rog să:
1. Fork proiectul
2. Creează un branch pentru feature-ul tău
3. Commit schimbările
4. Push pe branch
5. Deschide un Pull Request

## 📞 Suport

Pentru întrebări sau probleme, deschide un issue în repository.

---

**Bookmark Organizer Pro** - Organizarea bookmark-urilor niciodată nu a fost mai ușoară! 🚀
