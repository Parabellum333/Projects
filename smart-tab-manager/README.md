# Smart Tab Manager

O extensie Chrome inteligentă pentru gestionarea tab-urilor care folosește AI pentru a decide ce tab-uri să suspende și ce tab-uri să mențină active.

## 🎯 Funcționalități

- **Suspendare automată**: Suspendă tab-urile inactive după un timp configurabil (implicit 10 minute)
- **AI Recommendations**: Folosește OpenAI API pentru a învăța care tab-uri sunt importante pentru tine
- **Badge dinamic**: Afișează numărul de tab-uri active și suspendate în iconița extensiei
- **Site-uri excluse**: Poți exclude anumite site-uri de la suspendare (ex: gmail.com, docs.google.com)
- **Statistici detaliate**: Dashboard cu informații despre tab-uri suspendate și memorie economisită
- **Configurabil**: Setări personalizabile pentru timpul de suspendare

## 📁 Structura Proiectului

```
smart-tab-manager/
├── extension/                    # Extensia Chrome
│   ├── manifest.json            # Configurația extensiei (Manifest V3)
│   ├── background.js            # Service worker pentru logica de fundal
│   ├── popup.html               # Interfața dashboard-ului
│   ├── popup.js                 # Logica interfeței
│   └── icons/                   # Iconițe pentru extensie
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
│
├── backend/                      # Server Node.js pentru AI
│   ├── package.json             # Dependențe Node.js
│   ├── server.js                # Server Express principal
│   ├── database.js              # Gestionare bază de date SQLite
│   ├── .env.example             # Exemplu variabile de mediu
│   ├── data/                    # Director pentru baza de date
│   └── services/
│       └── aiService.js         # Serviciu AI pentru recomandări
│
└── README.md                    # Acest fișier
```

## 🚀 Instalare

### 1. Instalare Extensie Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `extension/` din acest proiect
5. Extensia va apărea în lista de extensii instalate

### 2. Instalare Backend (Opțional, pentru AI recommendations)

```bash
cd backend

# Instalează dependențele
npm install

# Copiază fișierul .env.example și configurează-l
cp .env.example .env

# Editează .env și adaugă cheia ta OpenAI
# OPENAI_API_KEY=sk-your-api-key-here

# Pornește serverul
npm start
```

Serverul va rula pe `http://localhost:3001`

## ⚙️ Configurare

### Variabile de Mediu (backend/.env)

```env
# Cheia ta OpenAI API (opțional, dar recomandat pentru AI recommendations)
OPENAI_API_KEY=sk-your-api-key-here

# Portul serverului
PORT=3001

# Calea către baza de date SQLite
DATABASE_PATH=./data/tabs.db
```

### Setări Extensie

După instalare, click pe iconița extensiei pentru a accesa dashboard-ul:

- **Timp suspendare**: Configurează după câte minute de inactivitate să fie suspendat un tab (1-60 minute)
- **Site-uri excluse**: Adaugă domenii care nu vor fi niciodată suspendate
- **Statistici**: Vezi câte tab-uri au fost suspendate și câți MB de memorie ai economisit

## 🔧 Utilizare

### Dashboard

Click pe iconița extensiei pentru a deschide dashboard-ul:

- **Tab-uri Totale**: Numărul total de tab-uri deschise
- **Suspendate**: Câte tab-uri au fost suspendate
- **Active**: Câte tab-uri sunt active
- **MB Economisiți**: Estimarea memoriei RAM economisite

### Acțiuni Disponibile

- **Salvează Setările**: Aplică modificările la timpul de suspendare
- **Adaugă Site**: Exclude un site de la suspendare
- **Reactivează Toate**: Reîncarcă toate tab-urile suspendate
- **Suspendă Toate**: Suspendă manual toate tab-urile inactive
- **Resetează Statisticile**: Șterge istoricul statisticilor

## 🤖 Cum Funcționează AI-ul

Extensia folosește un sistem hibrid de recomandări:

1. **Perioada de învățare**: Primele vizite pe un domeniu sunt monitorizate
2. **Analiza pattern-urilor**: După 5+ vizite, AI-ul analizează comportamentul
3. **Decizie inteligentă**: OpenAI evaluează:
   - Tipul domeniului (productivity, entertainment, etc.)
   - Frecvența vizitelor
   - Recența activității
   - Titlul și conținutul paginii

### Fallback fără OpenAI

Dacă nu configurezi o cheie OpenAI, backend-ul folosește logică bazată pe reguli:
- Domenii de productivitate (gmail.com, docs.google.com, notion.so) rămân active
- Domenii frecvent vizitate recent rămân active
- Alte tab-uri pot fi suspendate

## 📊 Baza de Date

Backend-ul folosește SQLite pentru a stoca:

- **suspend_events**: Istoricul tuturor tab-urilor suspendate
- **tab_patterns**: Pattern-uri de utilizare per domeniu
- **ai_recommendations**: Istoricul recomandărilor AI

## 🛠️ Dezvoltare

### Extensie Chrome

Fișierele principale:

- `manifest.json`: Configurația extensiei (permissions, background script, popup)
- `background.js`: Service worker care rulează continuu
- `popup.html` + `popup.js`: Interfața și logica dashboard-ului

### Backend Node.js

```bash
# Development mode cu auto-reload
npm run dev

# Production mode
npm start
```

API Endpoints:

- `POST /api/recommend`: Cere o recomandare AI pentru un tab
- `POST /api/suspend`: Loghează un eveniment de suspendare
- `GET /api/stats`: Obține statistici din baza de date
- `GET /api/health`: Health check

## 📝 Note Importante

1. **Permisiuni**: Extensia necesită permisiuni pentru:
   - `tabs`: Pentru a gestiona tab-urile
   - `storage`: Pentru a salva setările și statisticile
   - `alarms`: Pentru verificări periodice
   - `scripting`: Pentru a injecta cod în tab-uri

2. **Memorie**: Fiecare tab suspendat economisește aproximativ 50MB RAM

3. **Confidențialitate**: 
   - Datele sunt stocate local în chrome.storage
   - Doar URL-ul și titlul sunt trimise la backend (dacă este configurat)
   - OpenAI primește doar informații anonime despre browsing patterns

## 🐛 Troubleshooting

### Extensia nu funcționează
1. Verifică dacă Developer Mode este activat în chrome://extensions/
2. Reîncarcă extensia click pe butonul de refresh
3. Verifică consolele pentru erori (F12 → Console)

### Backend-ul nu pornește
1. Asigură-te că ai instalat dependențele: `npm install`
2. Verifică dacă portul 3001 este disponibil
3. Confirmă că fișierul .env există și este configurat corect

### AI recommendations nu funcționează
1. Verifică dacă OPENAI_API_KEY este setat în .env
2. Confirmă că serverul backend rulează
3. Verifică logs-urile serverului pentru erori

## 📄 Licență

Acest proiect este open-source și poate fi folosit liber.

## 🤝 Contribuție

Contribuțiile sunt bine-venite! Te rugăm să:
1. Fork-uiești repository-ul
2. Creezi un branch pentru feature-ul tău
3. Trimite un pull request

## 📞 Support

Pentru probleme sau întrebări, deschide un issue în repository.
