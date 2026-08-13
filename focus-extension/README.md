# Focus Mode - Extensie Chrome pentru Ascunderea Distragerilor

O extensie Chrome simplă care te ajută să te concentrezi ascunzând elementele care distrag atenția pe site-urile populare.

## 🎯 Funcționalități

- **Ascunde elemente distractive** pe:
  - **Twitter/X**: Trending topics, recomandări, sugestii de follow
  - **Facebook**: News feed, trending stories, conținut sponsorizat
  - **YouTube**: Videoclipuri sugerate, comentarii, sidebar

- **Toggle ON/OFF** direct din toolbar-ul browserului
- **Excludere site-uri**: Poți exclude oricare dintre site-urile suportate
- **Sincronizare setări**: Preferințele sunt salvate în chrome.storage și sincronizate între dispozitive

## 📁 Structura Extensiei

```
focus-extension/
├── manifest.json      # Configurația extensiei (Manifest V3)
├── content.js         # Content script pentru manipularea DOM
├── popup.html         # Interfața popup-ului din toolbar
├── popup.js           # Logica popup-ului
├── icons/             # Iconițe pentru extensie
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md          # Acest fișier
```

## 🚀 Instalare

### Metodă 1: Load Unpacked (Dezvoltare)

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `focus-extension`
5. Extensia va apărea în lista de extensii instalate

### Metodă 2: Chrome Web Store (Producție)

1. Comprima folderul `focus-extension` într-un fișier ZIP
2. Încarcă-l în [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. După aprobare, extensia va fi disponibilă public

## ⚙️ Utilizare

1. **Activare/Dezactivare**:
   - Click pe iconița extensiei în toolbar
   - Folosește toggle-ul "Ascunde distragerile" pentru a activa/dezactiva

2. **Excludere site-uri**:
   - În popup, selectează un site din dropdown
   - Click "Adaugă la excluderi"
   - Site-ul exclus va funcționa normal, fără ascunderea elementelor

3. **Reactivare site exclus**:
   - În secțiunea "Excluderi", click pe × lângă site-ul dorit

## 🔧 Tehnologii Folosite

- **Manifest V3**: Ultima versiune a API-ului Chrome Extensions
- **Content Scripts**: Pentru manipularea DOM pe paginile țintă
- **chrome.storage.sync**: Pentru salvarea și sincronizarea preferințelor
- **MutationObserver**: Pentru detectarea modificărilor dinamice ale DOM (SPA)

## 🛠️ Dezvoltare

### Cerințe

- Google Chrome sau Chromium
- Node.js (opțional, pentru tooling adițional)

### Debugging

1. Deschide `chrome://extensions/`
2. Găsește extensia "Focus Mode"
3. Click pe **Inspect views: background page** sau **popup** pentru a deschide DevTools
4. Pentru content script, deschide DevTools pe pagina țintă (Twitter, Facebook, YouTube)

### Modificare Selectori

Site-urile își pot schimba structura HTML. Dacă anumite elemente nu mai sunt ascunse:

1. Deschide pagina țintă în Chrome
2. Inspectează elementul pe care vrei să-l ascunzi
3. Identifică un selector CSS unic (class, id, data-testid, aria-label)
4. Actualizează `content.js` la secțiunea `selectors`

## 📝 Cum Funcționează

### Content Script (`content.js`)

1. Detectează site-ul curent (Twitter, Facebook, YouTube)
2. Aplică selectorii CSS corespunzători pentru a ascunde elementele
3. Folosește `MutationObserver` pentru a detecta conținut nou încărcat dinamic
4. Ascultă mesajele de la popup pentru actualizări în timp real

### Popup (`popup.html` + `popup.js`)

1. Citește setările din `chrome.storage.sync`
2. Afișează starea curentă (activ/dezactivat, site-uri excluse)
3. Permite utilizatorului să modifice setările
4. Trimite mesaje către content scripts pentru actualizări

### Storage

Setările sunt salvate în `chrome.storage.sync`:
```json
{
  "enabled": true,
  "excludedSites": ["facebook"]
}
```

## 🔒 Confidențialitate

- **Nu colectăm date personale**
- **Nu accesăm conținutul paginilor** (doar ascundem elemente specifice)
- **Nu trimitem date către servere externe**
- Toate setările sunt stocate local în browser

## 🐛 Depanare

### Extensia nu funcționează pe un site

1. Verifică dacă site-ul este în lista de excluderi
2. Reîmprospătează pagina (F5)
3. Verifică consolele pentru erori în DevTools

### Elementele reapar după scroll

- Extensia folosește MutationObserver, dar unele site-uri încarcă conținut foarte agresiv
- Încearcă să reîmprospătezi pagina
- Raportează problema pentru actualizarea selectorilor

## 📄 Licență

MIT License - liber de utilizat și modificat.

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rugăm să:

1. Fork repository-ul
2. Creează un branch pentru feature-ul tău (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📬 Contact

Pentru întrebări sau sugestii, deschide un issue în repository.

---

**Notă**: Această extensie este creată în scop educațional și de productivitate personală. Nu este afiliată cu Twitter, Facebook sau YouTube.
