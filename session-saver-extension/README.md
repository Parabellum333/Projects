# Session Saver - Extensie Chrome

O extensie Chrome puternică pentru salvarea și restaurarea sesiunilor de tab-uri, cu backup automat și funcționalități avansate de gestionare.

## 🚀 Funcționalități

### Salvare și Restaurare
- **Salvare sesiuni curente**: Salvează toate tab-urile și ferestrele deschise într-o singură sesiune
- **Denumire personalizată**: Poți da nume semnificative sesiunilor (ex: "Proiect A", "Cercetare")
- **Restaurare cu un click**: Deschide toate tab-urile dintr-o sesiune salvată instantaneu
- **Structură multi-ferastră**: Păstrează structura originală a ferestrelor

### Backup Automat
- **Programare flexibilă**: Backup zilnic sau săptămânal
- **Oră personalizabilă**: Alege ora optimă pentru backup automat
- **Identificare clară**: Backup-urile automate sunt marcate distinct

### Export/Import
- **Export JSON**: Descarcă toate sesiunile într-un fișier JSON
- **Import JSON**: Încarcă sesiuni din fișiere JSON externe
- **Backup externalizat**: Stochează sesiunile în afara browserului

### Dashboard Complet
- **Statistică în timp real**: Vezi numărul total de sesiuni, tab-uri și backup-uri
- **Căutare și filtrare**: Găsește rapid sesiunile dorite
- **Sortare multiple**: După dată, nume sau număr de tab-uri
- **Detalii sesiune**: Vizualizează toate tab-urile dintr-o sesiune
- **Gestiune completă**: Șterge, restaurează sau exportă sesiuni individuale

## 📁 Structura Proiectului

```
session-saver-extension/
├── manifest.json              # Configurația extensiei (Manifest V3)
├── background/
│   └── service-worker.js      # Service worker pentru backup automat
├── popup/
│   ├── popup.html             # Interfața popup
│   ├── popup.js               # Logica popup
│   └── styles.css             # Stiluri popup
├── dashboard/
│   ├── dashboard.html         # Interfața dashboard
│   ├── dashboard.js           # Logica dashboard
│   └── dashboard.css          # Stiluri dashboard
├── icons/
│   ├── icon16.png             # Iconiță 16x16
│   ├── icon48.png             # Iconiță 48x48
│   └── icon128.png            # Iconiță 128x128
└── README.md                  # Acest fișier
```

## 🔧 Instalare

### Pasul 1: Descarcă sau Clonează
```bash
cd /workspace
# Extensia este deja în session-saver-extension/
```

### Pasul 2: Deschide Chrome
1. Deschide Google Chrome
2. Navighează la `chrome://extensions/`
3. Activează **"Developer mode"** (colțul dreapta-sus)

### Pasul 3: Încarcă Extensia
1. Click pe **"Load unpacked"**
2. Selectează folderul `session-saver-extension`
3. Extensia va apărea în lista de extensii

### Pasul 4: Fixează în Toolbar (Opțional)
1. Click pe iconița puzzle din toolbar
2. Găsește "Session Saver"
3. Click pe pin pentru a o fixa

## 📖 Utilizare

### Salvarea unei Sesiuni
1. Click pe iconița extensiei în toolbar
2. Introdu un nume pentru sesiune (opțional)
3. Click pe **"💾 Salvează Sesiunea"**

### Restaurarea unei Sesiuni
**Din Popup:**
1. Click pe iconița extensiei
2. Găsește sesiunea dorită în listă
3. Click pe **"🔄 Restaurează"**

**Din Dashboard:**
1. Click pe **"Deschide Dashboard Complet"**
2. Caută sau sortează sesiunile
3. Click pe **"🔄 Restaurează"** sau **"👁️ Detalii"** pentru previzualizare

### Configurare Backup Automat
1. Deschide popup-ul sau dashboard-ul
2. Bifează **"Activează backup automat"**
3. Alege frecvența (Zilnic/Săptămânal)
4. Setează ora dorită
5. Setările se salvează automat

### Export/Import
**Export:**
1. Click pe **"📤 Export JSON"** (popup) sau **"📤 Export Toate"** (dashboard)
2. Fișierul se descarcă în folderul Downloads

**Import:**
1. Click pe **"📥 Import JSON"**
2. Selectează fișierul JSON exportat anterior
3. Sesiunile vor fi adăugate la cele existente

## 🔐 Permisiuni

Extensia folosește următoarele permisiuni Chrome:

| Permisiune | Scop |
|------------|------|
| `tabs` | Acces la URL-urile și titlurile tab-urilor pentru salvare |
| `windows` | Gestionarea ferestrelor pentru restaurare multi-ferastră |
| `storage` | Stocarea sesiunilor și setărilor local |
| `alarms` | Programarea backup-urilor automate |

**Notă:** Extensia NU accesează datele personale, parolele sau istoricul de navigare.

## 💾 Structura Datelor

### Sesiune (JSON)
```json
{
  "id": "1234567890",
  "name": "Proiect A",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "windows": [
    {
      "id": 1,
      "tabs": [
        {
          "url": "https://example.com",
          "title": "Exemplu",
          "active": true,
          "pinned": false
        }
      ]
    }
  ],
  "tabCount": 5,
  "autoBackup": false
}
```

### Setări Backup
```json
{
  "enabled": true,
  "frequency": "daily",
  "time": "02:00"
}
```

## 🛠️ Dezvoltare

### Cerințe
- Google Chrome 88+ (pentru Manifest V3)
- Editor de text (VS Code recomandat)

### Debugging
1. Deschide `chrome://extensions/`
2. Găsește Session Saver
3. Click pe **"Inspect views: service worker"** pentru background
4. Click pe popup → Click dreapta → **Inspect** pentru UI

### Modificări Cod
- **manifest.json**: Adaugă permisiuni sau modifică configurația
- **background/service-worker.js**: Logica de backup automat
- **popup/**: Interfața rapidă din toolbar
- **dashboard/**: Interfața completă de gestionare

### Build pentru Distribuție
```bash
# Comprimă extensia într-un ZIP
cd /workspace
zip -r session-saver.zip session-saver-extension/ -x "*.git*" -x "*.md"
```

## ❓ FAQ

**Întrebare:** Se pierd sesiunile dacă șterg extensia?  
**Răspuns:** Da, sesiunile sunt stocate local de extensie. Exportă-le înainte de dezinstalare.

**Întrebare:** Pot transfera sesiunile între calculatoare?  
**Răspuns:** Da, folosește funcția Export/Import JSON.

**Întrebare:** Backup-ul automat funcționează dacă Chrome e închis?  
**Răspuns:** Nu, Chrome trebuie să ruleze pentru backup automat.

**Întrebare:** Câte sesiuni pot salva?  
**Răspuns:** Limita este spațiul de stocare local (typically 5-10MB).

## 📝 Changelog

### v1.0.0
- ✅ Salvare sesiuni complete (toate ferestrele și tab-urile)
- ✅ Restaurare cu un click
- ✅ Backup automat programabil (zilnic/săptămânal)
- ✅ Export/Import JSON
- ✅ Dashboard complet cu statistici
- ✅ Căutare și sortare sesiuni
- ✅ Interfață modernă și responsive

## 📄 Licență

Acest proiect este open-source și poate fi folosit liber.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Pentru probleme sau sugestii, deschide un issue.

---

**Creat cu ❤️ pentru productivitate mai bună**
