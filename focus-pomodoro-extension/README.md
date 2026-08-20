# 🍅 Focus Pomodoro Timer - Extensie Chrome

O extensie Chrome care combină tehnica Pomodoro cu blocarea site-urilor distractive pentru a-ți maximiza productivitatea.

## ✨ Funcționalități

### 🔒 Mod Focus
- **Blochează site-uri distractive** (Facebook, Instagram, TikTok, YouTube, Reddit, Netflix etc.)
- **Listă personalizabilă** de site-uri blocate
- **Activare/dezactivare rapidă** din toolbar

### ⏱️ Timer Pomodoro
- **25 minute focus** + **5 minute pauză** (configurabil)
- **Tranziție automată** între sesiuni
- **Contor vizual** al timpului rămas
- **Buton Start/Pause/Reset**

### 📊 Urmărirea Progresului
- **Statistici zilnice** - sesiuni complete astăzi
- **Total sesiuni** - toate timpurile
- **Istoric** în chrome.storage

### 🔔 Notificări
- Notificare la **începutul fiecărei sesiuni**
- Notificare la **sfârșitul sesiunii de focus**
- Notificare la **sfârșitul pauzei**
- Opțional: pot fi dezactivate din setări

### 💾 Salvare Automată
- Toate preferințele sunt salvate în **chrome.storage.local**
- Istoricul sesiunilor este păstrat
- Setările persistă între sesiuni

## 🛠️ Instalare

### Pasul 1: Descarcă Extensia
```bash
cd /workspace/focus-pomodoro-extension
```

### Pasul 2: Deschide Chrome Extensions
1. Deschide Google Chrome
2. Mergi la `chrome://extensions/`
3. Activează **"Developer mode"** (colțul dreapta-sus)

### Pasul 3: Încarcă Extensia
1. Click pe **"Load unpacked"**
2. Selectează folderul `focus-pomodoro-extension`
3. Extensia va apărea în lista ta

### Pasul 4: Permisii
La prima instalare, Chrome va cere permisiuni pentru:
- Stocare date
- Trimitere notificări
- Blocare site-uri web

Acceptă toate permisiunile pentru funcționare corectă.

## 📖 Utilizare

### Pornire Timer Pomodoro
1. Click pe iconița extensiei în toolbar
2. Apasă **"Start"** pentru a începe o sesiune de focus
3. Timer-ul va număra invers 25 minute
4. La final, vei primi o notificare și va începe pauza de 5 minute

### Activare Mod Focus
1. În popup-ul extensiei, activează toggle-ul **"Mod Focus"**
2. Site-urile din lista de blocare vor fi inaccesibile
3. Dezactivează când vrei să accesezi site-urile din nou

### Personalizare Setări
1. Mergi la tab-ul **"Setări"**
2. Ajustează durata sesiunii de focus (1-60 minute)
3. Ajustează durata pauzei (1-30 minute)
4. Activează/dezactivează notificările

### Gestionare Site-uri Blocate
1. Mergi la tab-ul **"Site-uri Blocate"**
2. Vezi lista curentă de site-uri blocate
3. Adaugă site-uri noi (ex: `twitter.com`)
4. Șterge site-uri din listă cu butonul ×

## 📁 Structura Fișierelor

```
focus-pomodoro-extension/
├── manifest.json          # Configurație extensie (Manifest V3)
├── background.js          # Service worker - logica principală
├── popup.html             # Interfața utilizator
├── popup.js               # Script pentru popup
├── rules.json             # Reguli declarative net request
├── icons/
│   ├── icon16.png         # Iconiță 16x16
│   ├── icon48.png         # Iconiță 48x48
│   └── icon128.png        # Iconiță 128x128
└── README.md              # Documentație
```

## 🔧 Tehnologii Folosite

- **Manifest V3** - Cea mai recentă versiune Chrome Extensions
- **chrome.storage.local** - Stocare locală persistentă
- **chrome.notifications** - Sistem de notificări
- **chrome.declarativeNetRequest** - Blocare eficientă a site-urilor
- **chrome.alarms** - Timer precis pentru Pomodoro

## ⚙️ API-uri Chrome Utilizate

| API | Scop |
|-----|------|
| `chrome.storage.local` | Salvare setări și istoric |
| `chrome.notifications` | Notificări desktop |
| `chrome.declarativeNetRequest` | Blocare site-uri |
| `chrome.alarms` | Timer pentru sesiuni |
| `chrome.runtime.onMessage` | Comunicare popup-background |

## 🎯 Sfaturi de Utilizare

1. **Începe ziua cu Mod Focus activat** pentru a evita distragerile
2. **Personalizează lista de site-uri blocate** în funcție de slăbiciunile tale
3. **Folosește pauzele** pentru a te ridica de la birou și a te mișca
4. **Urmărește progresul zilnic** pentru a rămâne motivat
5. **Ajustează duratele** dacă 25/5 nu ți se potrivesc

## 🐛 Depanare

### Extensia nu blochează site-urile
- Verifică dacă **Mod Focus** este activat
- Asigură-te că site-ul este în lista de blocare
- Reîncarcă pagina după activarea modului Focus

### Nu primesc notificări
- Verifică setările de notificări ale browser-ului
- Activează notificările în setările extensiei
- Verifică setările sistemului de operare

### Timer-ul nu funcționează corect
- Reîncarcă extensia din `chrome://extensions/`
- Șterge datele extensiei și reia configurarea

## 📝 Note Importante

- Extensia necesită **Chrome 88+** pentru Manifest V3
- Blocarea site-urilor funcționează doar când **Mod Focus** este activ
- Datele sunt stocate local și nu sunt sincronizate între dispozitive
- Pentru performanță optimă, nu lăsa太多 tab-uri deschise

## 🚀 Viitoare Îmbunătățiri

- [ ] Sincronizare cloud a setărilor
- [ ] Statistici detaliate cu grafice
- [ ] Sunete personalizate pentru notificări
- [ ] Integrare cu Google Calendar
- [ ] Moduri predefinite (Deep Work, Quick Focus, etc.)

## 📄 Licență

Această extensie este creată pentru scopuri educaționale și de productivitate personală.

---

**Creat cu ❤️ pentru productivitate maximă!**
