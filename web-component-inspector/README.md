# 🔍 Web Component Inspector - Chrome Extension

O extensie Chrome pentru inspecția componentelor web (Web Components, React, Vue) fără a fi nevoie de cunoștințe de cod.

## 🚀 Funcționalități

- **Inspecție componente web**: Detectează și inspectează Web Components, componente React și Vue
- **Afișare props, state, events**: Vezi toate proprietățile, starea și evenimentele componentelor
- **Editare props în timp real**: Modifică proprietățile componentelor și vezi schimbările instantaneu
- **Istoric inspecții**: Salvează și accesează istoricul componentelor inspectate
- **Suport multi-framework**: React, Vue.js, Web Components native
- **Highlight vizual**: Evidențiază componenta selectată cu un overlay verde
- **DevTools panel**: Panou dedicat în Chrome DevTools pentru inspecție avansată

## 📁 Structura Extensiei

```
web-component-inspector/
├── manifest.json           # Manifestul extensiei (v3)
├── popup.html              # Interfața principală
├── popup.css               # Stiluri pentru popup
├── popup.js                # Logica pentru popup
├── devtools.html           # Panou DevTools
├── src/
│   ├── content.js          # Content script injectat în pagini
│   ├── background.js       # Service worker pentru fundal
│   └── devtools.js         # Script pentru panoul DevTools
├── icons/
│   ├── icon16.png          # Iconiță 16x16
│   ├── icon48.png          # Iconiță 48x48
│   └── icon128.png         # Iconiță 128x128
└── README.md               # Acest fișier
```

## 🛠️ Instalare

### Pasul 1: Descarcă sau clonează extensia

```bash
cd /workspace/web-component-inspector
```

### Pasul 2: Deschide Chrome și navighează la pagina de extensii

1. Deschide Chrome
2. Navighează la `chrome://extensions/`
3. Activează **"Developer mode"** din colțul din dreapta sus

### Pasul 3: Încarcă extensia

1. Click pe **"Load unpacked"**
2. Selectează folderul `web-component-inspector`
3. Extensia va apărea în lista de extensii active

## 🎯 Utilizare

### Inspecție rapidă

1. **Deschide popup-ul**: Click pe iconița extensiei în bara de instrumente
2. **Selectează element**: 
   - Click pe butonul "🎯 Select Element" 
   - Sau folosește shortcut-ul **Alt+Shift+Click** direct pe element
3. **Vezi detaliile**: Props, State, Events și Attributes vor fi afișate

### Editare Props

1. După selectarea unei componente, click pe **"✏️ Edit"** lângă secțiunea Props
2. Modifică valorile în editorul modal
3. Click pe **"Save Changes"** pentru a aplica modificările
4. Pagina se va re-renderiza automat cu noile valori

### Istoric Inspecții

1. Navighează la tab-ul **"History"**
2. Vezi lista componentelor inspectate anterior
3. Click pe o intrare pentru a re-selecta componenta
4. Folosește **"🗑️ Clear History"** pentru a șterge istoricul

### Setări

1. Navighează la tab-ul **"Settings"**
2. Configurează:
   - Auto-highlight la selecție
   - Număr maxim de itemi în istoric
   - Shortcut tastatură

## 🔧 Detecție Framework

Extensia detectează automat framework-ul folosit:

| Framework | Metodă detecție | Badge culoare |
|-----------|----------------|---------------|
| React | `__REACT_DEVTOOLS_GLOBAL_HOOK__` | Cyan (#61dafb) |
| Vue | `__VUE_DEVTOOLS_GLOBAL_HOOK__` | Green (#42b883) |
| Web Components | `customElements` + `shadowRoot` | Orange (#ff9800) |

## 📡 API chrome.storage

Extensia folosește `chrome.storage.local` pentru a salva:

```javascript
{
  inspectionHistory: [...],  // Istoric inspecții
  settings: {
    autoHighlight: true,     // Highlight automat
    maxHistoryItems: 50      // Maxim itemi în istoric
  }
}
```

## 🔌 Message Passing

### Content Script → Popup

```javascript
// Element selectat
chrome.runtime.sendMessage({
  action: 'elementSelected',
  data: componentData
});
```

### Popup → Content Script

```javascript
// Obținere date componentă
chrome.tabs.sendMessage(tabId, {
  action: 'getComponentData'
}, response => {
  console.log(response);
});

// Actualizare props
chrome.tabs.sendMessage(tabId, {
  action: 'updateProps',
  props: { newProp: 'value' }
}, response => {
  console.log(response.success);
});
```

## 🎨 Personalizare

### Culori badge framework

Editează `popup.css`:

```css
.badge.react { background: #61dafb; color: #282c34; }
.badge.vue { background: #42b883; color: white; }
.badge.web-components { background: #ff9800; color: white; }
```

### Mărime popup

Editează `popup.css`:

```css
body {
  width: 450px;        /* Lățime */
  min-height: 500px;   /* Înălțime minimă */
}
```

## 🐛 Depanare

### Extensia nu detectează componente

1. Reîncarcă pagina (F5)
2. Verifică console pentru erori
3. Asigură-te că framework-ul este încărcat

### Nu pot edita props

1. Unele props pot fi read-only
2. Componenta trebuie să suporte re-renderizare
3. Verifică permisiunile în manifest.json

### Istoricul nu se salvează

1. Verifică dacă chrome.storage.local funcționează
2. Șterge cache-ul extensiei
3. Reinstalează extensia

## 📄 Permisiuni

Extensia solicită următoarele permisiuni:

- `activeTab`: Acces la tab-ul activ pentru injecție script
- `storage`: Salvare istoric și setări
- `scripting`: Injectare content script
- `<all_urls>`: Funcționare pe orice site

## 🔮 Funcționalități Viitoare

- [ ] Suport Angular
- [ ] Export date inspecție (JSON, CSV)
- [ ] Comparație între stări
- [ ] Performance monitoring
- [ ] Custom selectors
- [ ] Screenshot componentă
- [ ] Copy selector CSS
- [ ] Dark mode UI

## 📝 License

MIT License - liber de utilizat și modificat

## 👨‍💻 Contribuție

1. Fork proiectul
2. Creează un branch nou (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 🆘 Support

Pentru probleme sau întrebări:
1. Verifică secțiunea de Depanare
2. Inspectează console pentru erori
3. Raportează issue pe repository

---

**Creat cu ❤️ pentru developeri web**
