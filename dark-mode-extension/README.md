# 🌙 Dark Mode Extension pentru Chrome

O extensie Chrome simplă și eficientă care forțează modul întunecat pe toate site-urile web.

## ✨ Funcționalități

- **Mod întunecat universal**: Activează modul întunecat pe orice site web folosind CSS filter `invert(1) hue-rotate(180deg)`
- **Excepții inteligente**: Imaginile, video-urile și alte elemente media sunt excluse automat pentru a păstra culorile naturale
- **Toggle ON/OFF**: Activează/dezactivează rapid din toolbar sau popup
- **Salvare preferințe**: Setările tale sunt salvate automat în storage-ul browserului
- **Lista de excepții**: Adaugă site-uri specifice unde nu dorești să se activeze modul întunecat
- **Interfață modernă**: Popup stilizat cu temă întunecată

## 📁 Structura Extensiei

```
dark-mode-extension/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── background.js          # Service worker pentru gestionarea extensiei
├── content.js             # Content script pentru injectarea CSS
├── popup.html             # Interfața popup
├── popup.js               # Logica interfeței popup
├── icons/
│   ├── icon16.png         # Iconiță 16x16
│   ├── icon48.png         # Iconiță 48x48
│   └── icon128.png        # Iconiță 128x128
└── README.md              # Acest fișier
```

## 🚀 Instalare

### Pasul 1: Descarcă sau clonează extensia

```bash
cd /workspace/dark-mode-extension
```

### Pasul 2: Deschide Chrome și navighează la pagina de extensii

1. Deschide Google Chrome
2. Navighează la `chrome://extensions/`
3. Activează **"Developer mode"** (colțul din dreapta sus)

### Pasul 3: Încarcă extensia

1. Click pe **"Load unpacked"**
2. Selectează folderul `dark-mode-extension`
3. Extensia va apărea în lista de extensii instalate

### Pasul 4: Fixează în toolbar (opțional)

1. Click pe iconița de puzzle din toolbar
2. Găsește "Dark Mode for All Sites"
3. Click pe pin 📌 pentru a fixa în toolbar

## 🎯 Utilizare

### Activare/Dezactivare Rapidă

- **Click pe iconiță**: Deschide popup-ul pentru control detaliat
- **Toggle switch**: Activează/dezactivează modul întunecat instantaneu
- **Click dublu pe iconiță**: Toggle rapid (dacă este configurat)

### Gestionarea Excepțiilor

#### Adaugă site-ul curent la excepții:
1. Navighează pe site-ul dorit
2. Deschide popup-ul extensiei
3. Click pe "Adaugă site-ul curent la excepții"

#### Adaugă manual un site:
1. Deschide popup-ul
2. Introdu numele domeniului (ex: `google.com`)
3. Click pe "Adaugă"

#### Elimină o excludere:
1. Deschide popup-ul
2. Găsește site-ul în lista de excepții
3. Click pe "Elimină"

## ⚙️ Cum Funcționează

### Tehnica CSS

Extensia folosește următorul CSS filter:

```css
html.dark-mode-enabled {
  filter: invert(1) hue-rotate(180deg);
}
```

Aceasta inversează culorile și apoi rotește nuanța cu 180° pentru a restabili culorile naturale ale pielii și altor elemente importante.

### Excepții pentru Media

Imaginile și video-urile primesc același filter inversat pentru a anula efectul:

```css
img, video, picture, canvas, svg, iframe {
  filter: invert(1) hue-rotate(180deg);
}
```

### Architecture

1. **Content Script** (`content.js`): Injectat în fiecare pagină web, aplică CSS-ul specific
2. **Background Script** (`background.js`): Gestionează storage-ul și comunicarea între componente
3. **Popup** (`popup.html` + `popup.js`): Interfața utilizator pentru control

## 🔧 Personalizare

### Schimbarea Iconiței

Înlocuiește fișierele din folderul `icons/` cu propriile iconițe PNG:
- `icon16.png` - 16x16 pixeli
- `icon48.png` - 48x48 pixeli  
- `icon128.png` - 128x128 pixeli

### Modificarea Culorilor

Editează `popup.html` și schimbă valorile CSS pentru culori:
- `#4CAF50` - Verde principal
- `#1a1a1a` - Fundal întunecat
- `#2a2a2a` - Fundal secundar

## 🐛 Troubleshooting

### Extensia nu funcționează pe anumite site-uri
- Unele site-uri (ex: chrome://, about:blank) nu permit injectarea de content scripts
- Verifică dacă site-ul este în lista de excepții

### Modul întunecat afectează imagini
- Reîmprospătează pagina (F5)
- Verifică dacă extensia este actualizată

### Setările nu se salvează
- Verifică permisiunile de storage în Chrome
- Încearcă să dezinstalezi și reinstalezi extensia

## 📋 Permisiuni

Extensia solicită următoarele permisiuni:

| Permisiune | Scop |
|------------|------|
| `activeTab` | Detectează tab-ul activ pentru a aplica dark mode |
| `storage` | Salvează preferințele utilizatorului |
| `scripting` | Injectează content script în pagini |
| `<all_urls>` | Funcționează pe toate site-urile web |

## 📝 Note Tehnice

- **Manifest V3**: Extensia folosește cel mai recent format Manifest V3
- **Service Worker**: Background script rulează ca service worker (nu ca page persistentă)
- **Storage Local**: Datele sunt stocate local în browser
- **All Frames**: Content script este injectat și în iframe-uri

## 🤝 Contribuție

Poți îmbunătăți extensia prin:
- Adăugarea de teme personalizate
- Implementarea unui timer pentru activare automată
- Suport pentru liste de excepții import/export

## 📄 Licență

Această extensie este open-source și poate fi modificată și distribuită liber.

---

**Creat cu ❤️ pentru o experiență web mai confortabilă**
