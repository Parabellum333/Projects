# AI Sidebar Assistant - Extensie Chrome

O extensie Chrome puternică care adaugă un sidebar AI în orice pagină web, folosind OpenAI API pentru sumarizare, chat cu PDF-uri și generare de conținut.

## 🚀 Funcționalități

### 1. **Sumarizează Pagina Curentă**
- Extrage automat conținutul paginii web
- Generează rezumate concise folosind AI
- Salvare automată în istoric

### 2. **Chat cu PDF**
- Încarcă documente PDF prin drag & drop
- Extragere automată a textului din PDF
- Pune întrebări despre conținutul PDF-ului
- Răspunsuri contextuale bazate pe document

### 3. **Generează Conținut**
- Selectează text pe orice pagină
- Generează conținut nou bazat pe selecție
- Suport pentru prompturi personalizate

### 4. **Istoric Conversații**
- Salvează automat toate interacțiunile
- Ștergere conversații din istoric
- Stocare locală în chrome.storage

### 5. **Sidebar Integrat**
- Design modern și responsive
- Deschidere/închidere cu animații fluide
- 4 tab-uri: Sumarizează, Chat PDF, Generează, Istoric

## 📁 Structura Proiectului

```
chrome-ai-sidebar-extension/
├── manifest.json          # Configurație extensie (Manifest V3)
├── background.js          # Service worker pentru API calls
├── content.js            # Script injectat în pagini
├── popup.html            # Interfață popup extensie
├── popup.js              # Logică popup
├── .env.example          # Template pentru API keys
├── README.md             # Documentație
├── lib/                  # Library externe (PDF.js)
└── icons/                # Iconițe extensie
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## 🔧 Instalare

### Pasul 1: Clonează sau Descarcă
```bash
cd chrome-ai-sidebar-extension
```

### Pasul 2: Configurează API Key
1. Deschide Chrome și mergi la `chrome://extensions/`
2. Activează "Developer mode" (colțul dreapta-sus)
3. Click pe extensia instalată → Options
4. Introdu OpenAI API Key-ul tău

Sau folosește popup-ul extensiei pentru a configura API key-ul.

### Pasul 3: Încarcă Extensia
1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează "Developer mode" în colțul dreapta-sus
3. Click pe "Load unpacked"
4. Selectează folderul `chrome-ai-sidebar-extension`

### Pasul 4: Utilizare
1. Navighează pe orice pagină web
2. Click pe iconița extensiei în toolbar
3. Click pe "Deschide Sidebar"
4. Folosește funcționalitățile AI!

## 🎯 Cum Se Folosește

### Sumarizare Pagină
1. Deschide sidebar-ul pe o pagină web
2. Mergi la tab-ul "Sumarizează"
3. Click pe "Rezumă Pagina Curentă"
4. Așteaptă generarea rezumatului

### Chat cu PDF
1. Deschide tab-ul "Chat PDF"
2. Trage un PDF în zona indicată sau click pentru încărcare
3. Așteaptă procesarea documentului
4. Scrie întrebări despre conținutul PDF

### Generare Conținut
1. Selectează text pe orice pagină
2. Deschide tab-ul "Generează"
3. Click pe "Preia Text Selectat"
4. Completează promptul și click "Generează"

### Istoric
1. Deschide tab-ul "Istoric"
2. Vezi toate conversațiile salvate
3. Șterge conversații nedorite cu butonul 🗑️

## 🔐 Securitate

- API Key-ul este stocat securizat în `chrome.storage.sync`
- Toate call-urile către OpenAI sunt făcute din background script
- Nu se stochează date sensibile în cloud
- PDF-urile sunt procesate local în browser

## 🛠️ Tehnologii Folosite

- **Chrome Extensions Manifest V3** - Standardul actual pentru extensii
- **OpenAI GPT-4o-mini** - Model AI pentru generare conținut
- **PDF.js** - Library pentru procesare PDF
- **Vanilla JavaScript** - Fără framework-uri externe
- **CSS Custom** - Design modern fără library externe

## ⚙️ Configurare Avansată

### Schimbare Model AI
Editează `background.js` și modifică modelul:
```javascript
model: 'gpt-4o-mini' // Poți schimba în 'gpt-4', 'gpt-3.5-turbo', etc.
```

### Personalizare Sidebar
Editează CSS-ul din `content.js` pentru a modifica:
- Culori
- Dimensiuni
- Animații

## 🐛 Troubleshooting

### Sidebar nu se deschide
- Reîncarcă pagina (F5)
- Verifică consolele pentru erori (F12)
- Asigură-te că API key-ul este configurat

### Eroare API
- Verifică dacă API key-ul este valid
- Testează conexiunea din popup
- Verifică quota OpenAI

### PDF nu se încarcă
- Asigură-te că fișierul este PDF valid
- Verifică dimensiunea fișierului (recomandat < 10MB)
- Unele PDF-uri scanate pot necesita OCR

## 📝 Permisiuni

Extensia cere următoarele permisiuni:
- `activeTab` - Pentru a interacționa cu pagina curentă
- `storage` - Pentru a salva API key și istoric
- `scripting` - Pentru a injecta content script
- `<all_urls>` - Pentru a funcționa pe orice pagină web

## 📄 License

MIT License - liber pentru uz personal și comercial

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rog să:
1. Fork repository-ul
2. Creează un branch pentru feature (`git checkout -b feature/NewFeature`)
3. Commit changes (`git commit -m 'Add NewFeature'`)
4. Push to branch (`git push origin feature/NewFeature`)
5. Deschide un Pull Request

## 📞 Support

Pentru probleme sau întrebări:
- Deschide un issue în repository
- Contactează developer-ul

---

**Creat cu ❤️ folosind OpenAI API**
