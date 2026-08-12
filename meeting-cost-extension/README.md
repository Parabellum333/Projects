# Meeting Cost Calculator - Chrome Extension

O extensie Chrome care calculează costul întâlnirilor în timp real pentru Google Meet, Zoom și Microsoft Teams.

## 🎯 Funcționalități

- **Detectare automată a platformelor**: Google Meet, Zoom, Microsoft Teams
- **Calculator de cost în timp real**: Afișează costul cumulativ al întâlnirii pe măsură ce aceasta progresează
- **Salariu personalizabil**: Introdu salariul orar sau anual pentru calcul precis
- **Tracking participanți**: Calculează costul total bazat pe numărul de participanți
- **Overlay interactiv**: Afișaj elegant cu duration, cost total, cost per persoană
- **Istoric întâlniri**: Salvează automat toate întâlnirile în chrome.storage
- **Export rapoarte**: Exportă datele în format CSV sau JSON (săptămânal/lunar)
- **Indicatori vizuali**: Culori de avertizare când costul devine semnificativ

## 📁 Structura Extensiei

```
meeting-cost-extension/
├── manifest.json          # Configurație extensie (Manifest V3)
├── background/
│   └── background.js      # Service worker pentru logică backend
├── content/
│   ├── content.js         # Script injectat în paginile meeting-urilor
│   └── styles.css         # Stiluri pentru overlay
├── popup/
│   ├── popup.html         # Interfața popup extensie
│   └── popup.js           # Logică interfață popup
├── icons/
│   ├── icon16.png         # Iconiță 16x16
│   ├── icon48.png         # Iconiță 48x48
│   └── icon128.png        # Iconiță 128x128
└── README.md              # Acest fișier
```

## 🚀 Instalare

### Metodă 1: Load Unpacked (Development)

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `meeting-cost-extension`
5. Extensia este acum instalată!

### Metodă 2: Chrome Web Store (Production)

1. Comprimă folderul într-un ZIP
2. Încarcă în [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Publică extensia

## ⚙️ Configurare

După instalare:

1. Click pe iconița extensiei în toolbar
2. Navighează la tab-ul **Settings**
3. Introdu:
   - **Hourly Rate**: Salariul tău orar (ex: 50 USD/EUR)
   - **Annual Salary**: Salariul anual (opțional, va calcula automat hourly rate)
   - **Currency**: Selectează moneda (USD, EUR, GBP, RON)
4. Click **Save Settings**

## 💡 Utilizare

### În timpul unei întâlniri

1. Intră într-o întâlnire pe Google Meet, Zoom sau Teams
2. Overlay-ul va apărea automat în colțul dreapta-sus
3. Vezi în timp real:
   - ⏱️ **Duration**: Timpul scurs
   - 💰 **Total Cost**: Costul cumulativ al întâlnirii
   - 👥 **Participants**: Numărul de participanți detectați
   - 📊 **Cost Breakdown**: Cost per persoană și cost per minut

### Controale Overlay

- **Minimize**: Ascunde conținutul, păstrează doar header-ul
- **Close**: Ascunde overlay-ul (tracking continuă în background)
- Overlay-ul se închide automat când părăsești întâlnirea

### Vizualizare Istoric

1. Click pe iconița extensiei
2. Navighează la tab-ul **History**
3. Vezi ultimele 20 de întâlniri cu:
   - Platforma
   - Data și durata
   - Numărul de participanți
   - Costul total

### Export Rapoarte

1. Click pe iconița extensiei
2. Navighează la tab-ul **Export**
3. Selectează perioada:
   - Last Week (ultimele 7 zile)
   - Last Month (ultimele 30 zile)
   - All Time (toate întâlnirile)
4. Selectează formatul:
   - **CSV**: Pentru Excel/Google Sheets
   - **JSON**: Pentru procesare programatică
5. Click **Export Data**

## 🔧 Tehnologii Utilizate

- **Manifest V3**: Cea mai recentă versiune a API-ului Chrome Extensions
- **Service Workers**: Înlocuiesc background pages pentru eficiență
- **Content Scripts**: Injectare cod în paginile meeting-urilor
- **chrome.storage.local**: Stocare locală persistentă
- **MutationObserver**: Detectare schimbări DOM în timp real
- **CSS Modern**: Gradient-uri, backdrop-filter, animații

## 🎨 Personalizare

### Schimbare culori overlay

Editează `content/styles.css`:

```css
#meeting-cost-overlay {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  /* Modifică culorile aici */
}
```

### Adăugare platforme noi

Editează `content/content.js` și adaugă în `PLATFORM_CONFIG`:

```javascript
'new-platform': {
  domain: 'platform.example.com',
  selectors: {
    participants: '[class*="participant"]',
    meetingEnd: 'button[aria-label*="Leave"]',
    header: '[class*="header"]'
  },
  classPrefix: 'new-platform'
}
```

## 🔒 Confidențialitate

- **Fără tracking extern**: Toate datele sunt stocate local în chrome.storage
- **Fără servere externe**: Extensia funcționează 100% local
- **Fără cookies third-party**: Nu colectăm date personale
- **Open source**: Poți verifica tot codul sursă

## 🐛 Depanare

### Overlay-ul nu apare

1. Verifică dacă ești pe o platformă suportată (meet.google.com, zoom.us, teams.microsoft.com)
2. Asigură-te că ești într-o întâlnire activă (butonul de Leave vizibil)
3. Reîncarcă pagina
4. Verifică console pentru erori (F12 → Console)

### Costul nu se actualizează

1. Verifică setările (hourly rate configurat corect)
2. Verifică dacă participant count se actualizează
3. Reîncarcă extensia din chrome://extensions/

### Istoricul nu se salvează

1. Verifică permisiunile extensiei
2. Asigură-te că chrome.storage.local funcționează
3. Șterge cache-ul extensiei și reîncearcă

## 📊 Exemple de Calcul

### Exemplu 1: Meeting individual
- **Hourly Rate**: $50/oră
- **Durata**: 30 minute
- **Participanți**: 2
- **Cost Total**: $50 × 0.5 ore × 2 = **$50**

### Exemplu 2: Team meeting
- **Hourly Rate**: €40/oră
- **Durata**: 1 oră
- **Participanți**: 8
- **Cost Total**: €40 × 1 oră × 8 = **€320**

### Exemplu 3: Company all-hands
- **Hourly Rate**: £60/oră (media)
- **Durata**: 2 ore
- **Participanți**: 50
- **Cost Total**: £60 × 2 ore × 50 = **£6,000**

## 🤝 Contribuție

Contribuțiile sunt binevenite! Pași:

1. Fork repository-ul
2. Creează un branch nou (`git checkout -b feature/nume-feature`)
3. Commit schimbările (`git commit -m 'Adaugă feature nou'`)
4. Push la branch (`git push origin feature/nume-feature`)
5. Deschide un Pull Request

## 📝 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 📞 Suport

Pentru întrebări sau probleme:
- Deschide un issue pe GitHub
- Trimite un email la support@example.com

## 🗺️ Roadmap

- [ ] Integrare cu Google Calendar pentru estimări pre-meeting
- [ ] Notificări când costul atinge un prag
- [ ] Statistici avansate (cost pe proiect, departament)
- [ ] Integrare Slack/Teams pentru rapoarte automate
- [ ] Suport pentru Webex, GoToMeeting
- [ ] Multi-language support

---

**Creat cu ❤️ pentru productivitate și transparență în business**
