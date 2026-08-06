# YouTube Shorts Blocker - Extensie Chrome

O extensie simplă pentru Chrome care blochează toate YouTube Shorts.

## Funcționalități

- 🚫 **Ascunde butonul "Shorts"** din bara de navigare laterală
- 🔄 **Redirecționează URL-urile** `/shorts/` către `/watch?v=`
- 👁️ **Ascunde Shorts-urile** din feed-ul principal
- 📱 **Ascunde Shorts-urile** din secțiunea "Pentru tine" și recomandări
- ⚡ **Toggle ON/OFF** direct din toolbar-ul extensiei
- 💾 **Salvează preferința** în chrome.storage.sync

## Structura Extensiei

```
youtube-shorts-blocker/
├── manifest.json       # Configurația extensiei (Manifest V3)
├── background.js       # Service worker pentru redirecționare URL
├── content.js          # Content script pentru ascunderea elementelor
├── popup.html          # Interfața popup
├── popup.js            # Script pentru gestionarea toggle-ului
└── icons/
    ├── icon16.png      # Iconiță 16x16
    ├── icon48.png      # Iconiță 48x48
    └── icon128.png     # Iconiță 128x128
```

## Instalare

### Pasul 1: Descarcă sau clonează repository-ul

```bash
git clone <repository-url>
cd youtube-shorts-blocker
```

### Pasul 2: Deschide Chrome și mergi la pagina de extensii

1. Deschide Google Chrome
2. Navighează la `chrome://extensions/`
3. Activează **"Developer mode"** (Mod dezvoltator) din colțul din dreapta sus

### Pasul 3: Încarcă extensia

1. Click pe **"Load unpacked"** (Încarcă decomprimat)
2. Selectează folderul `youtube-shorts-blocker`
3. Extensia va apărea în lista de extensii instalate

### Pasul 4: Fixează extensia în toolbar (opțional)

1. Click pe iconița de puzzle din toolbar
2. Găsește "YouTube Shorts Blocker"
3. Click pe pin pentru a fixa extensia în toolbar

## Utilizare

1. **Activare/Dezactivare:**
   - Click pe iconița extensiei în toolbar
   - Folosește switch-ul pentru a activa/dezactiva blocarea

2. **Starea se salvează automat:**
   - Preferința ta este salvată în chrome.storage.sync
   - Se sincronizează între dispozitivele tale Chrome

## Cum Funcționează

### Background Script (`background.js`)
- Monitorizează navigarea în tab-uri
- Detectează URL-urile care conțin `/shorts/`
- Redirecționează automat către `/watch?v=<video-id>`

### Content Script (`content.js`)
- Rulează pe fiecare pagină YouTube
- Ascunde elementele DOM care conțin Shorts
- Folosește MutationObserver pentru a detecta conținut nou (YouTube este SPA)
- Ascultă mesajele de la popup pentru toggle

### Popup (`popup.html` + `popup.js`)
- Interfață simplă cu toggle switch
- Comunică cu storage-ul pentru a salva preferința
- Trimite mesaje la content script pentru actualizare în timp real

## Tehnologii Utilizate

- **Manifest V3** - Ultima versiune de manifest pentru extensii Chrome
- **Service Workers** - Pentru background script
- **Chrome Storage API** - Pentru salvarea preferințelor
- **MutationObserver** - Pentru detectarea modificărilor DOM
- **CSS Selectors** - Pentru identificarea elementelor Shorts

## Compatibilitate

- Google Chrome 88+
- Microsoft Edge 88+ (pe bază de Chromium)
- Alte browsere bazate pe Chromium care suportă Manifest V3

## Note Importante

⚠️ **YouTube se actualizează frecvent** - Selectorii CSS se pot schimba odată cu actualizările interfeței YouTube. Dacă observi că unele Shorts nu sunt ascunse, poate fi necesară actualizarea selectorilor din `content.js`.

⚠️ **YouTube este o aplicație SPA** - Extensia folosește MutationObserver pentru a monitoriza modificările DOM și a ascunde Shorts-urile încărcate dinamic.

## Depanare

### Extensia nu funcționează
1. Verifică dacă este activată în `chrome://extensions/`
2. Reîncarcă pagina YouTube
3. Verifică consolele pentru erori (F12 → Console)

### Unele Shorts încă apar
1. YouTube a actualizat interfața
2. Deschide issue pe repository pentru actualizarea selectorilor

### Toggle nu funcționează
1. Verifică permisiunile extensiei
2. Încearcă să dezactivezi și reactivezi extensia

## Dezinstalare

1. Mergi la `chrome://extensions/`
2. Găsește "YouTube Shorts Blocker"
3. Click pe "Remove" (Elimină)

## Licență

Acest proiect este open-source și poate fi utilizat liber.

## Contribuții

Contribuțiile sunt binevenite! Dacă găsești bug-uri sau ai sugestii de îmbunătățire, te rog să deschizi un issue sau un pull request.

---

**Notă:** Această extensie este creată în scopuri educaționale și de productivitate personală. Nu este afiliată cu YouTube sau Google.
