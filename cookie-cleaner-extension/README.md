# 🍪 Cookie Cleaner - Extensie Chrome

O extensie Chrome simplă și eficientă pentru ștergerea automată a cookie-urilor, care îți protejează confidențialitatea online.

## ✨ Funcționalități

- **🔄 Ștergere automată**: Cookie-urile sunt șterse automat la închiderea fiecărui tab sau a browserului
- **🚫 Site-uri excluse**: Poți exclude anumite site-uri de la curățare (utile pentru site-urile unde ești logat)
- **📊 Statistici în timp real**: Urmărește câte cookie-uri au fost șterse și când a avut loc ultima curățare
- **⚙️ Setări persistente**: Preferințele tale sunt salvate în chrome.storage.sync
- **🔘 Toggle ON/OFF**: Activează sau dezactivează curățarea cu un singur click
- **🧹 Curățare manuală**: Buton pentru curățarea imediată a tuturor cookie-urilor

## 📁 Structura Extensiei

```
cookie-cleaner-extension/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── background.js          # Service worker pentru logica de fundal
├── popup.html             # Interfața utilizatorului
├── popup.js               # Script pentru interfață
├── icons/
│   ├── icon16.png         # Iconiță 16x16
│   ├── icon48.png         # Iconiță 48x48
│   └── icon128.png        # Iconiță 128x128
└── README.md              # Acest fișier
```

## 🚀 Instalare

### Pasul 1: Descarcă sau clonează extensia

```bash
cd /workspace/cookie-cleaner-extension
```

### Pasul 2: Deschide Chrome și navighează la pagina de extensii

1. Deschide Google Chrome
2. Navighează la `chrome://extensions/`
3. Activează **"Developer mode"** (Mod dezvoltator) din colțul dreapta-sus

### Pasul 3: Încarcă extensia

1. Click pe **"Load unpacked"** (Încarcă decompletat)
2. Selectează folderul `cookie-cleaner-extension`
3. Extensia va apărea în lista de extensii activate

## 🎯 Cum se utilizează

### Activare/Dezactivare

- Folosește switch-ul **"Activare curățare"** din popup pentru a activa sau dezactiva funcționalitatea

### Excluderea site-urilor

1. Deschide popup-ul extensiei (click pe iconiță)
2. În secțiunea **"Site-uri excluse"**, introdu domeniul (ex: `google.com`)
3. Apasă **"Adaugă"** sau Enter
4. Site-ul va apărea în lista de excluderi și cookie-urile sale nu vor fi șterse

### Vizualizarea statisticilor

- **Cookie-uri șterse**: Numărul total de cookie-uri eliminate
- **Ultima curățare**: Data și ora ultimei acțiuni de curățare

### Curățare manuală

- Apasă butonul **"Curăță acum"** pentru a șterge imediat toate cookie-urile (exceptând site-urile excluse)

### Resetare statistici

- Apasă butonul **"Resetează stats"** pentru a reseta contorul la zero

## 🔧 API-uri Chrome Utilizate

- **chrome.cookies**: Gestionarea cookie-urilor (citire, ștergere)
- **chrome.tabs**: Detectarea închiderii tab-urilor
- **chrome.storage.sync**: Salvarea preferințelor și statisticilor
- **chrome.alarms**: Curățare periodică (din oră în oră)
- **chrome.runtime**: Comunicare între componente

## ⚙️ Permisiuni

Extensia solicită următoarele permisiuni:

| Permisiune | Motiv |
|------------|-------|
| `cookies` | Necesara pentru a citi și șterge cookie-urile |
| `tabs` | Pentru a detecta când se închide un tab |
| `storage` | Pentru a salva setările și statisticile |
| `alarms` | Pentru curățare periodică |
| `<all_urls>` | Pentru a accesa cookie-urile de pe orice site |

## 🛡️ Confidențialitate

- **Fără colectare de date**: Extensia nu colectează sau transmite date personale
- **Stocare locală**: Toate setările sunt stocate local în chrome.storage.sync
- **Open source**: Codul este transparent și poate fi auditat

## 📝 Note Tehnice

### Manifest V3

Această extensie folosește **Manifest V3**, cea mai recentă versiune a formatului de extensii Chrome, care oferă:
- Securitate îmbunătățită
- Performanță optimizată
- Confidențialitate sporită

### Service Worker

`background.js` rulează ca service worker, ceea ce înseamnă că:
- Se activează doar când este necesar
- Consumă mai puține resurse
- Este mai eficient decât background pages din versiunile anterioare

### Gestionarea cookie-urilor

Extensia șterge cookie-urile în următoarele situații:
1. La închiderea unui tab (dacă nu este exclus)
2. La închiderea browserului (onSuspend)
3. La fiecare oră (alarmă periodică)
4. Manual, la cererea utilizatorului

## 🐛 Depanare

### Extensia nu șterge cookie-urile

1. Verifică dacă este activată (toggle ON)
2. Asigură-te că site-ul nu este în lista de excluderi
3. Verifică permisiunile în `chrome://extensions/`

### Setările nu se salvează

1. Asigură-te că ești logat în Chrome cu un cont Google
2. Verifică dacă chrome.storage.sync funcționează corect

### Iconița nu apare

1. Reîncarcă extensia din `chrome://extensions/`
2. Verifică dacă fișierele PNG există în folderul `icons/`

## 📄 Licență

Această extensie este creată în scop educațional și poate fi modificată și distribuită liber.

## 🤝 Contribuție

Sugestiile și îmbunătățirile sunt binevenite! Poți:
- Raporta bug-uri
- Sugera noi funcționalități
- Contribui cu cod

## 📞 Suport

Pentru întrebări sau probleme, verifică secțiunea de depanare sau consultă documentația Chrome Extensions: https://developer.chrome.com/docs/extensions/

---

**Creat cu ❤️ pentru confidențialitatea ta online**
