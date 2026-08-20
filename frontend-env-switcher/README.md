# Frontend Environment Switcher - Extensie Chrome

O extensie Chrome utilă pentru dezvoltatorii frontend care lucrează cu multiple medii de dezvoltare.

## 🚀 Funcționalități

- **Comutare rapidă între medii**: Schimbă instantaneu între localhost, staging, preview și producție
- **Detectare automată a URL-urilor de dezvoltare**: Recunoaște automat localhost, 127.0.0.1, ngrok și domenii .local
- **Badge vizual în toolbar**: Afișează "DEV" când ești pe un mediu de dezvoltare
- **Medii personalizate**: Adaugă propriile medii (staging, preview, QA, etc.)
- **Sincronizare cloud**: Preferințele sunt salvate în chrome.storage.sync
- **Păstrează path-ul și query params**: La comutarea între medii, se păstrează ruta și parametrii URL

## 📁 Structura Extensiei

```
frontend-env-switcher/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── background.js          # Service worker pentru logica din spate
├── popup.html             # Interfața popup-ului
├── popup.css              # Stiluri pentru popup
├── popup.js               # Logica interfeței popup
└── icons/
    ├── icon16.png         # Iconiță 16x16
    ├── icon48.png         # Iconiță 48x48
    └── icon128.png        # Iconiță 128x128
```

## 🛠️ Instalare

### Mod Development

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `frontend-env-switcher`
5. Extensia este acum instalată!

### Verificare Instalare

- Ar trebui să vezi iconița extensiei în toolbar
- Când navighezi pe localhost, vei vedea badge-ul "DEV"

## 📖 Utilizare

### Comutare Rapidă

1. Navighează pe un proiect (ex: `http://localhost:3000/dashboard`)
2. Click pe iconița extensiei în toolbar
3. Apasă butonul mediului dorit (Development, Staging, Preview, Production)
4. Vei fi redirecționat automat către URL-ul corespunzător

### Configurare Medii Personalizate

Pentru a configura comutarea între medii:

1. **Deschide popup-ul** extensiei
2. **Completează formularul**:
   - **Nume Proiect**: ex: `localhost:3000`, `myapp`, `project-name`
   - **Nume Mediu**: ex: `production`, `staging`, `preview`
   - **URL**: ex: `https://myapp.production.com`
3. **Click pe "Adaugă Mediu"**

### Exemplu de Configurare

Pentru un proiect cu următoarele medii:

| Proiect | Mediu | URL |
|---------|-------|-----|
| localhost:3000 | development | http://localhost:3000 |
| localhost:3000 | staging | https://staging.myapp.com |
| localhost:3000 | production | https://myapp.com |
| my-ngrok-app | production | https://myapp.com |

### Detectare Automată

Extensia detectează automat URL-urile de dezvoltare:

- `http://localhost:3000` ✅
- `http://127.0.0.1:8080` ✅
- `https://abc123.ngrok.free.app` ✅
- `http://myapp.local` ✅

## 🔧 API Chrome Folosit

- **chrome.tabs**: Pentru a obține și actualiza tab-ul activ
- **chrome.storage.sync**: Pentru salvarea configurațiilor
- **chrome.action**: Pentru badge și interacțiunea cu toolbar-ul
- **chrome.runtime.onMessage**: Pentru comunicarea între popup și background

## 💡 Sfaturi de Utilizare

1. **Denumire consistentă**: Folosește același nume de proiect pentru toate mediile
2. **URL-uri complete**: Include întotdeauna protocolul (https://)
3. **Organizare**: Grupează mediile pe proiecte pentru o gestionare ușoară
4. **Backup**: Configurațiile sunt sincronizate automat în contul Google

## 🎨 Personalizare

Poți personaliza extensia modificând:

- **popup.css**: Pentru culori și stiluri
- **background.js**: Pentru pattern-uri de detectare suplimentare
- **manifest.json**: Pentru permisiuni și configurații

## 🔒 Permisiuni

Extensia solicită următoarele permisiuni:

- `tabs`: Pentru a accesa URL-ul tab-ului activ și a naviga între medii
- `storage`: Pentru a salva configurațiile mediilor
- `activeTab`: Pentru a interacționa cu tab-ul curent

## 🐛 Depanare

### Extensia nu detectează mediul de dezvoltare

- Verifică dacă URL-ul conține localhost, 127.0.0.1 sau ngrok
- Adaugă manual configurația în secțiunea "Gestionează Mediile"

### Butonul de comutare nu funcționează

- Asigură-te că ai configurat URL-ul pentru mediul respectiv
- Verifică consolele pentru erori (chrome://extensions → Inspect views)

### Configurațiile nu se salvează

- Verifică dacă ești logat în Chrome pentru sync
- Încearcă să ștergi și să adaugi din nou configurația

## 📝 License

MIT License - liber pentru uz personal și comercial

## 🤝 Contribuție

Contribuțiile sunt binevenite! Poți:

1. Adăuga pattern-uri noi de detectare
2. Îmbunătăți UI/UX
3. Adăuga funcționalități noi (export/import configurații, etc.)

---

**Dezvoltat pentru developerii frontend care vor eficiență** 🚀
