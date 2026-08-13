# Custom Dashboard - Extensie Chrome

O extensie Chrome care înlocuiește pagina implicită "New Tab" cu un dashboard personalizat complet funcțional.

## 🌟 Funcționalități

### Widget-uri Incluse
- **🌤️ Vremea** - Afișează temperatura, descrierea și locația (folosește Open-Meteo API gratuit)
- **🔗 Link-uri Rapide** - Accesează rapid site-urile tale preferate cu favicon automat
- **📅 Calendar** - Calendar interactiv cu navigare lunară și evidențierea zilei curente
- **🔔 Notificări** - Sistem de notificări personale cu timestamp relativ

### Personalizare
- **3 Layout-uri**: Grid (implicit), Listă, Compact
- **Fundal Personalizat**:
  - Culoare solidă
  - Gradient (două culori)
  - Imagine (URL sau upload local)
- **Widget-uri Toggle** - Activează/dezactivează fiecare widget individual
- **Salvare Automată** - Toate preferințele sunt salvate în chrome.storage.sync

### UI/UX
- Ceas digital în timp real
- Salutări contextuale (dimineața/zii/seara)
- Data curentă afișată
- Design responsive pentru toate dimensiunile de ecran
- Animații fluide și efecte hover
- Glassmorphism design modern

## 📁 Structura Proiectului

```
custom-dashboard-extension/
├── manifest.json          # Configurare extensie (Manifest V3)
├── dashboard.html         # Pagina principală
├── styles.css            # Stiluri CSS
├── dashboard.js          # Logică JavaScript
├── README.md             # Documentație
└── icons/
    ├── icon48.png        # Iconiță 48x48px
    ├── icon128.png       # Iconiță 128x128px
    └── create-icons.html # Utilitar generare iconițe
```

## 🚀 Instalare

### Pasul 1: Descarcă/Clonează Extensia
```bash
cd custom-dashboard-extension
```

### Pasul 2: Deschide Chrome Extensions
1. Deschide Chrome
2. Navighează la `chrome://extensions/`
3. Activează **"Developer mode"** (colțul dreapta-sus)

### Pasul 3: Încarcă Extensia
1. Click pe **"Load unpacked"**
2. Selectează folderul `custom-dashboard-extension`
3. Extensia este acum instalată!

### Pasul 4: Testează
1. Deschide un tab nou (`Ctrl+T` sau `Cmd+T`)
2. Vei vedea dashboard-ul personalizat în locul paginii default

## ⚙️ Utilizare

### Setări Dashboard
Click pe butonul ⚙️ din header pentru a accesa setările:

#### Layout
- **Grid**: Widget-urile aranjate în grid responsive
- **Listă**: Widget-urile într-o singură coloană
- **Compact**: Widget-uri mai mici, mai multe pe rând

#### Fundal
1. Alege tipul: Culoare / Gradient / Imagine
2. Pentru culoare: selectează din color picker
3. Pentru gradient: alege două culori
4. Pentru imagine: introdu URL sau încarcă fișier local

#### Widget-uri Vizibile
Bifează/debifează widget-urile pe care vrei să le afișezi

### Adaugă Link Rapid
1. Click "+ Adaugă Link" în widget-ul Link-uri Rapide
2. Introdu titlul și URL-ul
3. Click "Salvează"
4. Link-ul apare instantaneu și se salvează automat

### Adaugă Notificare
1. Click "+ Adaugă Notificare" în widget-ul Notificări
2. Introdu titlul și mesajul
3. Click "Salvează"
4. Notificarea apare cu timestamp relativ ("Chiar acum", "Acum 5 minute", etc.)

### Calendar
- Folosește săgețile `<` și `>` pentru navigare între luni
- Ziua curentă este evidențiată
- Zilele din lunile adiacente sunt estompate

## 🔧 Tehnologii Folosite

- **Manifest V3** - Ultima versiune Chrome Extension API
- **chrome.storage.sync** - Salvare preferințe în cloud
- **HTML5 + CSS3 + Vanilla JavaScript** - Fără dependențe externe
- **Open-Meteo API** - Date meteo gratuite, fără API key
- **Google Favicon Service** - Preluare automată favicon

## 🎨 Customizare Avansată

### Modificare Culori Default
Editează `dashboard.js`, secțiunea `defaultSettings`:

```javascript
const defaultSettings = {
    background: {
        type: 'gradient',
        gradientStart: '#667eea',  // Schimbă prima culoare
        gradientEnd: '#764ba2'     // Schimbă a doua culoare
    }
};
```

### Adaugă Widget Nou
1. Adaugă HTML în `dashboard.html`
2. Adaugă stiluri în `styles.css`
3. Implementează logica în `dashboard.js`
4. Actualizează `defaultSettings.widgets`

### Schimbă Locația Default pentru Vreme
În `dashboard.js`, modifică URL-ul API-ului:
```javascript
const response = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=YOUR_CITY&count=1...');
```

## 🔒 Confidențialitate

- **Fără tracking** - Extensia nu colectează date personale
- **Fără server extern** - Toate datele sunt stocate local în chrome.storage
- **API gratuit** - Open-Meteo nu necesită autentificare
- **Open source** - Poți inspecta tot codul

## 🐛 Depanare

### Extensia nu apare
- Verifică dacă "Developer mode" este activat
- Reîncarcă extensia din `chrome://extensions/`

### Widget-ul Vreme nu funcționează
- Verifică conexiunea la internet
- API-ul Open-Meteo poate fi temporar indisponibil

### Setările nu se salvează
- Verifică dacă sync-ul Chrome este activat
- Încearcă să resetezi setările și să reconfigurezi

### Fundalul imagine nu se afișează
- Asigură-te că URL-ul este valid și accesibil
- Pentru imagini locale, folosește upload-ul

## 📝 Licență

Acest proiect este open source și poate fi modificat și distribuit liber.

## 🤝 Contribuție

Sugestii de îmbunătățire:
- Widget meteo cu geolocație automată
- Integrare Google Calendar
- Widget liste TODO
- Temă întunecată/deschisă automată
- Support pentru multiple profiluri

---

**Creat cu ❤️ pentru productivitate zilnică**
