# Email Tracker Blocker - Extensie Chrome

🛡️ **O extensie Chrome care blochează pixelii de urmărire din emailuri în Gmail, Outlook și Yahoo Mail.**

## Funcționalități

- ✅ **Detectează și blochează pixelii de urmărire** în Gmail, Outlook, Yahoo Mail
- 📊 **Afișează numărul de trackere blocate** în timp real
- 📋 **Listă detaliată** cu trackerele blocate recent
- 💾 **Salvare automată** a preferințelor în chrome.storage
- 🔘 **Toggle ON/OFF** pentru activare/dezactivare rapidă
- 🎨 **Interfață modernă** și ușor de utilizat

## Structura Extensiei

```
email-tracker-blocker/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── background.js          # Service worker pentru blocarea trackerelor
├── rules.json            # Reguli declarative net request
├── popup.html            # Interfața popup
├── popup.css             # Stiluri popup
├── popup.js              # Logica popup
├── icons/
│   ├── icon16.png        # Iconiță 16x16
│   ├── icon48.png        # Iconiță 48x48
│   └── icon128.png       # Iconiță 128x128
└── README.md             # Acest fișier
```

## Instalare

### Pasul 1: Descarcă sau clonează repository-ul

```bash
cd /workspace/email-tracker-blocker
```

### Pasul 2: Deschide Chrome și navighează la pagina de extensii

1. Deschide Google Chrome
2. Navighează la `chrome://extensions/`
3. Activează **"Developer mode"** (butonul din dreapta sus)

### Pasul 3: Încarcă extensia

1. Click pe **"Load unpacked"**
2. Selectează folderul `email-tracker-blocker`
3. Extensia este acum instalată! 🎉

## Utilizare

### Activare/Dezactivare

1. Click pe iconița extensiei în bara de instrumente Chrome
2. Folosește toggle-ul pentru a activa/dezactiva blocarea

### Vizualizare Trackere Blocate

- Popup-ul afișează numărul total de trackere blocate
- Lista detaliată arată:
  - Domeniul tracker-ului
  - Numărul de blocări
  - Tipul resursei (image, xmlhttprequest)
  - Timpul scurs de la blocare

### Resetare Contor

- Click pe butonul "Resetează" pentru a șterge istoricul

## Cum Funcționează

### Tehnologie de Blocare

Extensia folosește **Chrome Declarative Net Request API** pentru a intercepta și bloca cererile către domenii cunoscute de tracking:

```javascript
// Exemplu de regulă de blocare
{
  "id": 1,
  "priority": 1,
  "action": { "type": "block" },
  "condition": {
    "urlFilter": "||trackingpixel.com^",
    "resourceTypes": ["image", "xmlhttprequest"]
  }
}
```

### Domenii de Tracking Blocate

Extensia include o listă extinsă de domenii cunoscute pentru tracking:

- **Servicii Email Marketing**: Mailchimp, SendGrid, Constant Contact
- **Platforme CRM**: Salesforce, HubSpot, Pardot
- **Analytics**: Google Analytics, Mixpanel, Segment
- **Mobile Attribution**: AppsFlyer, Branch, Adjust
- **ȘI MULTE ALTELE** (vezi `rules.json` și `background.js`)

## Personalizare

### Adăugare Domenii Proprii

Editează fișierul `rules.json` pentru a adăuga reguli personalizate:

```json
{
  "id": 21,
  "priority": 1,
  "action": { "type": "block" },
  "condition": {
    "urlFilter": "||domeniul-tau-de-tracking.com^",
    "resourceTypes": ["image", "xmlhttprequest"]
  }
}
```

### Modificare Listă Domenii

Editează array-ul `TRACKING_DOMAINS` din `background.js`.

## Permisiuni

Extensia solicită următoarele permisiuni:

- `declarativeNetRequest` - Pentru blocarea cererilor de rețea
- `storage` - Pentru salvarea preferințelor
- `tabs` - Pentru detectarea contextului

## Confidențialitate

✅ **Această extensie NU colectează date personale**
- Toate datele sunt stocate local în chrome.storage
- Nu se transmit informații către servere externe
- Codul este open-source și transparent

## Compatibilitate

- ✅ Gmail (web)
- ✅ Outlook (web)
- ✅ Yahoo Mail (web)
- ✅ Orice alt client de email web

## Depanare

### Extensia nu blochează trackere

1. Verifică dacă extensia este activată (toggle ON)
2. Reîmprospătează pagina de email
3. Verifică consolele Chrome DevTools pentru erori

### Contorul nu se actualizează

1. Închide și redeschide popup-ul
2. Click pe butonul "Reîmprospătează"

### Iconița nu apare

1. Verifică `chrome://extensions/` dacă extensia este încărcată
2. Asigură-te că fișierele din `icons/` există

## Dezvoltare

### Cerințe

- Google Chrome 88+
- Node.js (opțional, pentru tooling)

### Structura Codului

#### `manifest.json`
Configurația extensiei conform Manifest V3.

#### `background.js`
Service worker care:
- Gestionează lista de domenii de tracking
- Ascultă evenimentele de blocare
- Actualizează storage-ul cu statistici
- Răspunde la mesajele de la popup

#### `rules.json`
Reguli declarative pentru Chrome Declarative Net Request API.

#### `popup.html` / `popup.css` / `popup.js`
Interfața utilizatorului afișată la click pe iconiță.

## License

MIT License - Liber de utilizat și modificat.

## Contribuție

Contribuțiile sunt binevenite! 

1. Fork repository-ul
2. Creează un branch pentru feature (`git checkout -b feature/NumeFeature`)
3. Commit schimbările (`git commit -m 'Adaugă feature nou'`)
4. Push la branch (`git push origin feature/NumeFeature`)
5. Deschide un Pull Request

## Suport

Pentru întrebări sau probleme:
- Deschide un issue în repository
- Verifică documentația Chrome Extensions: https://developer.chrome.com/docs/extensions/

---

**Protejează-ți confidențialitatea astăzi!** 🔒
