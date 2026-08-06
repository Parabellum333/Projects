# 🎯 YouTube Focus Mode - Extensie Chrome

O extensie Chrome care elimină elementele care distrag atenția pe YouTube, ajutându-te să te concentrezi pe conținutul pe care îl urmărești.

## Funcționalități

- ✅ **Elimină videoclipurile sugerate** - Ascunde secțiunea laterală cu recomandări
- ✅ **Elimină comentariile** - Scapă de distragerile din secțiunea de comentarii
- ✅ **Elimină playlist-urile laterale** - Nu mai fi ispitit de playlist-uri
- ✅ **Elimină Shorts-urile din feed** - Curăță homepage-ul de Shorts
- ✅ **Buton ON/OFF** - Activează/dezactivează rapid din toolbar
- ✅ **Salvare automată** - Preferințele sunt salvate în chrome.storage

## Structura Extensiei

```
youtube-focus-extension/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── content.js             # Script pentru manipularea DOM-ului
├── background.js          # Service worker pentru fundal
├── popup.html             # Interfața popup-ului
├── popup.js               # Logica popup-ului
├── icons/                 # Iconi pentru extensie
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md              # Acest fișier
```

## Instrucțiuni de Instalare

### Pasul 1: Descarcă/Clonează Extensia

Dacă ai descărcat acest repository, navighează la folderul `youtube-focus-extension`.

### Pasul 2: Deschide Chrome Extensions

1. Deschide Google Chrome
2. Navighează la `chrome://extensions/` în bara de adresă
3. SAU mergi la Meniu (⋮) → More Tools → Extensions

### Pasul 3: Activează Developer Mode

În colțul din dreapta sus al paginii Extensions, activează switch-ul **"Developer mode"**.

### Pasul 4: Încarcă Extensia

1. Click pe butonul **"Load unpacked"** care a apărut
2. Navighează și selectează folderul `youtube-focus-extension`
3. Extensia va fi instalată și activată automat

### Pasul 5: Verifică Instalarea

- Ar trebui să vezi iconița extensiei (🎯) în toolbar-ul Chrome
- Dacă nu este vizibilă, click pe puzzle-ul din toolbar și fixeaz-o (pin)

## Utilizare

1. **Activează/Dezactivează**: Click pe iconița extensiei și folosește switch-ul ON/OFF
2. **Navighează pe YouTube**: Elementele distractive vor fi ascunse automat
3. **Setările se salvează**: Preferința ta este salvată și persistă între sesiuni

## Cum Funcționează

Extensia folosește un **content script** care:
- Detectează elementele HTML specifice YouTube (#secondary, #comments, #playlist, Shorts)
- Le ascunde folosind CSS display:none
- Folosește MutationObserver pentru a detecta încărcări dinamice (YouTube este un SPA)

**Background service worker**-ul gestionează:
- Salvarea preferințelor în chrome.storage.sync
- Comunicarea între popup și content script

## Dezinstalare

1. Mergi la `chrome://extensions/`
2. Găsește "YouTube Focus Mode"
3. Click pe **"Remove"**

## Compatibilitate

- **Browser**: Google Chrome 88+
- **Manifest Version**: 3 (MV3)
- **Site**: youtube.com (toate subdomeniile)

## Notă Tehnică

Această extensie ascunde elementele vizual, dar nu le elimină din codul sursă al paginii. YouTube își poate actualiza structura HTML, ceea ce ar putea necesita actualizări ale selectorilor CSS în `content.js`.

## Contribuții

Dacă găsești bug-uri sau vrei să adaugi funcționalități, feel free să faci fork și pull request.

## Licență

MIT License - Folosește liber!

---

**Enjoy focus time on YouTube! 🎯**
