# 🛡️ AdBlocker & Tracker Blocker - Extensie Chrome

O extensie Chrome modernă pentru blocarea reclamelor și trackerelor, construită cu Manifest V3 și declarativeNetRequest API.

## ✨ Funcționalități

- **🚫 Blocare reclame**: Blochează request-uri către domenii de publicitate (EasyList-style)
- **🔒 Blocare trackere**: Previne tracking-ul de la Google, Facebook, Twitter, LinkedIn, TikTok, etc.
- **📊 Contor în timp real**: Afișează numărul de reclame blocate în badge-ul extensiei
- **➕ Domenii custom**: Permite utilizatorului să adauge domenii proprii pentru blocare
- **⚡ Toggle ON/OFF**: Activează/dezactivează rapid protecția
- **💾 Persistență date**: Setările și statisticile sunt salvate local

## 📁 Structura Proiectului

```
adblocker-extension/
├── manifest.json          # Configurație extensie (Manifest V3)
├── background.js          # Service worker pentru logică backend
├── popup.html             # Interfața principală
├── popup.js               # Logică interfață popup
├── icons/
│   ├── icon16.png         # Iconiță 16x16
│   ├── icon48.png         # Iconiță 48x48
│   └── icon128.png        # Iconiță 128x128
└── rules/
    ├── ads.json           # Reguli blocare reclame (20 domenii)
    ├── trackers.json      # Reguli blocare trackere (20 domenii)
    └── custom.json        # Reguli domenii custom (inițial gol)
```

## 🔧 Instalare

### Metodă 1: Load unpacked (pentru dezvoltare)

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `adblocker-extension`
5. Extensia este acum instalată și activă!

### Metodă 2: Chrome Web Store (producție)

1. Comprimă folderul într-un ZIP
2. Încarcă în [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Completează informațiile și trimite spre review

## 🎯 Cum Funcționează

### Architecture

Extensia folosește **Manifest V3** cu **declarativeNetRequest API**, care este mai eficient și mai privat decât vechiul webRequest API:

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Popup     │────▶│   Storage    │◀────│  Background │
│   (UI)      │◀────│   (Chrome)   │────▶│  (Service)  │
└─────────────┘     └──────────────┘     └─────────────┘
                            │
                            ▼
                   ┌──────────────┐
                   │  Rulesets    │
                   │  (JSON)      │
                   └──────────────┘
```

### Regulile de Blocare

Regulile sunt definite în fișiere JSON separate:

- **ads.json**: Conține 20+ domenii de publicitate (doubleclick.net, googlesyndication.com, etc.)
- **trackers.json**: Conține 20+ domenii de tracking (google-analytics.com, facebook.net, etc.)
- **custom.json**: Generat dinamic din input-ul utilizatorului

Fiecare regulă specifică:
- ID unic
- Prioritate
- Acțiune (block)
- Condiții (urlFilter, resourceTypes)

### Exemplu regulă:

```json
{
  "id": 1,
  "priority": 1,
  "action": { "type": "block" },
  "condition": {
    "urlFilter": "doubleclick.net",
    "resourceTypes": ["script", "image", "xmlhttprequest", "sub_frame"]
  }
}
```

## 🎮 Utilizare

### Toggle ON/OFF

1. Click pe iconița extensiei
2. Folosește switch-ul din popup
3. Badge-ul se schimbă în "OFF" când este dezactivat

### Adaugă Domeniu Custom

1. Deschide popup-ul extensiei
2. Introdu domeniul în câmpul text (ex: `ads.example.com`)
3. Click "Adaugă" sau apasă Enter
4. Domeniul apare în lista de mai jos

### Șterge Domeniu Custom

1. Găsește domeniul în listă
2. Click butonul "Șterge" din dreptul lui

### Resetează Contorul

- Click "Resetează contorul" pentru a reseta la 0

## 🔐 Permisiuni

Extensia cere următoarele permisiuni:

| Permisiune | Motiv |
|------------|-------|
| `declarativeNetRequest` | Blocare request-uri către servere de reclame |
| `storage` | Salvare setări și statistici |
| `tabs` | Detectare tab-uri active |
| `activeTab` | Acces la tab-ul curent |
| `<all_urls>` | Aplicare reguli pe toate site-urile |

## 🛠️ Tehnologii

- **Manifest V3**: Ultima versiune de extensii Chrome
- **declarativeNetRequest API**: Blocare eficientă la nivel de rețea
- **Chrome Storage API**: Persistență locală
- **HTML/CSS/JS Vanilla**: Fără framework-uri externe

## 📊 Statistici

Extensia ține evidența:
- Număr total de request-uri blocate
- Număr de domenii custom adăugate
- Status curent (ON/OFF)

Toate datele sunt stocate local în `chrome.storage.local`.

## 🚀 Dezvoltare

### Debugging

1. Deschide `chrome://extensions/`
2. Găsește extensia și click **Inspect views: background page**
3. Folosește DevTools pentru debugging

### Actualizare reguli

Pentru a adăuga noi domenii la lista hardcoded:

1. Editează `rules/ads.json` sau `rules/trackers.json`
2. Adaugă o nouă intrare cu ID unic
3. Reîncarcă extensia (`chrome://extensions/` → Refresh)

### Build pentru producție

```bash
# Comprimă pentru Chrome Web Store
cd adblocker-extension
zip -r ../adblocker-extension.zip .
```

## ⚠️ Limitări

- **Maxim 5000 de reguli statice** (limita Chrome)
- **Maxim 1000 de reguli dinamice** (pentru domenii custom)
- Unele site-uri pot detecta blocatoarele și pot afișa mesaje anti-adblock

## 📝 Licență

MIT License - liber pentru uz personal și comercial.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Tipuri de contribuții acceptate:

- Noi domenii în listele de blocare
- Îmbunătățiri UI/UX
- Bug fixes
- Documentație

## 📞 Suport

Pentru probleme sau întrebări:
- Verifică consolele DevTools
- Asigură-te că Manifest V3 este suportat (Chrome 88+)
- Dezactivează alte extensii de adblock pentru conflicte

---

**Notă**: Această extensie este creată în scop educațional și de îmbunătățire a experienței de navigare. Respectați întotdeauna termenii de serviciu ai site-urilor vizitate.
