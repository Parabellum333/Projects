# YouTube Shorts Auto Scroller - Chrome Extension

O extensie Chrome care derulează automat YouTube Shorts la intervale personalizabile.

## 🎬 Funcționalități

- **Detectare automată**: Recunoaște URL-urile `/shorts/` de pe YouTube
- **Auto-scroll**: Derulează la următorul Short la fiecare 5 secunde (implicit)
- **Buton floating**: Control Pauză/Play direct pe pagina YouTube
- **Interval personalizat**: Setează interval între 3-10 secunde
- **Persistență**: Salvează preferințele în `chrome.storage`
- **Draggable**: Poziționează butonul floating unde dorești

## 📁 Structura Extensiei

```
youtube-shorts-auto-scroller/
├── manifest.json          # Configurație extensie (Manifest V3)
├── content.js             # Content script principal
├── popup.html             # Interfață setări
├── popup.js               # Logică popup
├── icons/
│   ├── icon16.png         # Iconiță 16x16
│   ├── icon48.png         # Iconiță 48x48
│   └── icon128.png        # Iconiță 128x128
└── README.md              # Acest fișier
```

## 🚀 Instalare

### Pasul 1: Descarcă sau clonează repository-ul

```bash
cd /workspace
```

### Pasul 2: Deschide Chrome și navighează la Extensions

1. Deschide Chrome
2. Navighează la `chrome://extensions/`
3. Activează **Developer mode** (colțul din dreapta sus)

### Pasul 3: Încarcă extensia

1. Click pe **Load unpacked**
2. Selectează folderul `/workspace` (sau folderul care conține `manifest.json`)
3. Extensia va apărea în lista de extensii instalate

### Pasul 4: Verifică instalarea

- Ar trebui să vezi iconița extensiei în bara de extensii Chrome
- Dacă nu, click pe puzzle-ul din dreapta și fixeaz-o

## 📖 Utilizare

### Metoda 1: Buton Floating (Recomandat)

1. Navighează la `https://www.youtube.com/shorts/`
2. Vei vedea un buton roșu circular în colțul din dreapta-jos
3. **Click stânga**: Pornește/Oprește auto-scroll
4. **Click dreapta**: Deschide panoul de setări
5. **Drag**: Mută butonul în orice poziție

### Metoda 2: Popup Extensie

1. Click pe iconița extensiei în bara Chrome
2. Setează intervalul dorit (3-10 secunde)
3. Click pe **Start Auto-Scroll**
4. Navighează la orice Short pe YouTube

## ⚙️ Setări

| Setare | Valoare implicită | Interval permis |
|--------|-------------------|-----------------|
| Interval scroll | 5 secunde | 3-10 secunde |
| Auto-start | Dezactivat | On/Off |

## 🔧 Tehnologii Folosite

- **Manifest V3**: Cea mai recentă versiune de manifest Chrome
- **Content Scripts**: Injectare cod în paginile YouTube
- **chrome.storage.sync**: Sincronizare setări între dispozitive
- **MutationObserver**: Detectare navigare SPA (Single Page Application)
- **Keyboard Events**: Simulare taste pentru scroll natural

## 🎯 Cum Funcționează

1. **Detectare Shorts**: Verifică dacă URL conține `/shorts/`
2. **SetInterval**: La fiecare N secunde, execută scroll
3. **Scroll Methods**:
   - Trimite eveniment `ArrowDown` (metoda cea mai compatibilă)
   - Scroll programatic cu `window.scrollBy()`
4. **Floating Button**: Element DOM injectat în pagină cu evenimente custom

## 🐛 Depanare

### Extensia nu funcționează

1. Verifică că ești pe `youtube.com/shorts/`
2. Reîncarcă pagina (F5)
3. Verifică consolele pentru erori (`F12` → Console)

### Butonul floating nu apare

1. Șterge cache-ul browserului
2. Dezactivează și reactivează extensia
3. Verifică dacă alte extensii nu blochează injectarea

### Scroll-ul nu funcționează corect

1. Asigură-te că video-ul este vizibil în viewport
2. Încearcă să dai click manual o dată pe pagină
3. Modifică intervalul la o valoare mai mare

## 📝 Note Importante

- Extensia funcționează doar pe `https://www.youtube.com/*`
- Nu necesită permisiuni speciale în afară de `storage`
- Setările sunt sincronizate automat prin contul Google
- Compatibil cu YouTube Dark Mode

## 🔒 Confidențialitate

Această extensie:
- ❌ Nu colectează date personale
- ❌ Nu track-uiește activitatea utilizatorului
- ❌ Nu se conectează la servere externe
- ✅ Stochează local doar preferințele de interval

## 📄 Licență

MIT License - Libera utilizare și modificare

## 🤝 Contribuții

Sugestii și bug reports sunt bine venite!

---

**Distracție plăcută cu YouTube Shorts!** 🎉
