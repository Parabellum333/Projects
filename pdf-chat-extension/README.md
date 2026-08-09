# 📄 PDF Chat AI - Extensie Chrome

O extensie Chrome care îți permite să încarci PDF-uri locale, să extragi textul și să discuți cu AI despre conținutul acestora folosind OpenAI API.

## ✨ Funcționalități

- **Încărcare PDF local**: Selectează sau trage fișiere PDF direct în extensie
- **Extragere text cu PDF.js**: Textul este extras automat din toate paginile PDF-ului
- **Chat cu AI**: Discută cu OpenAI GPT despre conținutul PDF-ului tău
- **Marcare text**: Evidențiază porțiuni importante din conversație
- **Salvare conversații**: Istoricul conversațiilor este salvat în chrome.storage
- **Export conversații**: Descarcă conversațiile ca fișiere text
- **Interfață modernă**: Design responsive și intuitiv

## 📁 Structura Proiectului

```
pdf-chat-extension/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── popup.html            # Interfața principală
├── icons/                # Iconițe pentru extensie
│   ├── icon16.svg
│   ├── icon48.svg
│   └── icon128.svg
├── lib/                  # Librării externe
│   ├── pdf.min.js        # PDF.js library
│   └── pdf.worker.min.js # PDF.js worker
├── scripts/
│   ├── popup.js          # Logica principală a popup-ului
│   └── background.js     # Service worker pentru operațiuni backend
├── styles/
│   └── popup.css         # Stiluri CSS
├── .env.example          # Exemplu de configurare
└── README.md             # Acest fișier
```

## 🚀 Instalare

### 1. Clonează sau descarcă proiectul

```bash
cd pdf-chat-extension
```

### 2. Obține un OpenAI API Key

1. Mergi la [platform.openai.com](https://platform.openai.com)
2. Creează un cont sau autentifică-te
3. Generează un nou API Key
4. Copiază key-ul într-un loc sigur

### 3. Încarcă extensia în Chrome

1. Deschide Chrome și mergi la `chrome://extensions/`
2. Activează **Developer mode** (colțul din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `pdf-chat-extension`
5. Extensia va apărea în lista de extensii

### 4. Configurează API Key

1. Click pe iconița extensiei în browser
2. Introdu OpenAI API Key în câmpul dedicat
3. Apasă **Salvează**

## 📖 Utilizare

### Încărcarea unui PDF

1. Deschide extensia făcând click pe iconița din toolbar
2. Trage un fișier PDF în zona indicată sau click pentru a selecta
3. Așteaptă procesarea - textul va fi extras automat

### Chat cu AI

1. După încărcarea PDF-ului, secțiunea de chat devine activă
2. Scrie întrebarea ta în câmpul de text
3. Apasă **Trimite** sau Enter
4. AI va răspunde bazat pe conținutul PDF-ului

### Gestionarea Conversațiilor

- **Șterge conversația**: Resetează istoricul chat-ului
- **Exportă conversația**: Descarcă conversația ca fișier .txt
- Conversațiile sunt salvate automat în chrome.storage

## 🔧 Dezvoltare

### Cerințe

- Chrome versiunea 88+
- Un editor de text (VS Code recomandat)

### Modificarea codului

1. Editează fișierele din folderul `pdf-chat-extension`
2. Reîncarcă extensia din `chrome://extensions/` (butonul refresh)
3. Testează funcționalitățile

### Structura Codului

#### `manifest.json`
Configurația extensiei conform Manifest V3:
- Permisiuni: storage, activeTab
- Host permissions: api.openai.com
- Background service worker
- Content scripts pentru PDF.js

#### `popup.js`
Logica principală:
- Gestionarea încărcării PDF
- Extragerea textului cu PDF.js
- Comunicarea cu OpenAI API
- Salvarea/încărcarea conversațiilor

#### `background.js`
Service worker pentru:
- Apeluri API către OpenAI
- Gestionarea storage-ului
- Curățare periodică a datelor

#### `popup.css`
Stiluri moderne cu:
- Gradient backgrounds
- Animații smooth
- Responsive design
- Custom scrollbars

## 🔒 Confidențialitate

- **Datele tale rămân locale**: PDF-urile și conversațiile sunt stocate în chrome.storage.local
- **Doar tu ai acces la API Key**: Key-ul este stocat local în browser
- **Fără tracking**: Extensia nu colectează date personale

## ⚠️ Limitări

- **Limita de caractere**: Doar primele 15.000 de caractere din PDF sunt trimise la AI
- **Costuri API**: Folosirea OpenAI API poate genera costuri conform tarifelor OpenAI
- **PDF-uri mari**: Fișierele foarte mari pot dura mai mult la procesare

## 🛠️ Depanare

### Extensia nu apare în Chrome
- Verifică dacă Developer mode este activat
- Reîncarcă extensia din pagina de extensions

### Eroare la încărcarea PDF
- Asigură-te că fișierul este un PDF valid
- Verifică dimensiunea fișierului (recomandat < 10MB)

### Eroare API OpenAI
- Verifică dacă API Key este corect
- Asigură-te că ai credit disponibil în contul OpenAI
- Verifică conexiunea la internet

### PDF.js nu se încarcă
- Verifică dacă fișierele din folderul `lib/` există
- Reîncarcă extensia

## 📝 Licență

Acest proiect este open-source și poate fi folosit liber.

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rog să:

1. Fork the project
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 📞 Suport

Pentru întrebări sau probleme:
- Deschide un issue în repository
- Verifică documentația PDF.js: https://mozilla.github.io/pdf.js/
- Documentația OpenAI: https://platform.openai.com/docs

---

**Creat cu ❤️ pentru comunitatea Chrome Extensions**
