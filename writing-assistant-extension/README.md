# Writing Assistant Chrome Extension

O extensie Chrome pentru asistență la scriere folosind OpenAI API.

## Funcționalități

- **Reformulează**: Rescrie textul păstrând același sens, făcându-l mai captivant și natural
- **Corectează**: Corectează greșelile de gramatică, ortografie și punctuație
- **Clarifică**: Face textul mai clar și mai concis

### Caracteristici principale:

- ✅ Butoane injectate în orice câmp textarea/input
- ✅ Suport pentru limba română și engleză
- ✅ Detectare automată a limbii
- ✅ Istoric al modificărilor (ultimele 50 de intrări)
- ✅ Context menu click-dreapta pentru selecții
- ✅ Diff view pentru compararea textelor
- ✅ Design responsive și modern

## Structura extensiei

```
writing-assistant-extension/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── background/
│   └── background.js      # Service worker pentru logica principală
├── content/
│   ├── content.js         # Script pentru injectarea butoanelor
│   └── styles.css         # Stiluri CSS pentru interfață
├── popup/
│   ├── popup.html         # Interfața popup
│   ├── popup.css          # Stiluri popup
│   └── popup.js           # Logica popup
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── README.md
└── .env.example
```

## Instalare

### 1. Clone sau descarcă repository-ul

```bash
cd writing-assistant-extension
```

### 2. Configurează cheia API

Copiază fișierul `.env.example` într-un fișier nou (opțional, pentru referință):

```bash
cp .env.example .env
```

### 3. Încarcă extensia în Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (buton din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `writing-assistant-extension`
5. Extensia va apărea în lista de extensii

### 4. Configurează cheia OpenAI API

1. Click pe iconița extensiei în bara de instrumente Chrome
2. Introdu cheia ta OpenAI API (începe cu `sk-`)
3. Apasă **Save Key**
4. Selectează limba preferată (Română, English sau Auto-detect)

## Utilizare

### În orice câmp text:

1. **Focus pe câmp**: Dă click pe orice textarea sau input field
2. **Apar butoanele**: Trei butoane colorate vor apărea sub câmp
3. **Selectează acțiunea**:
   - 🟣 **Reformulează/Reformulate** - Rescrie textul
   - 🟢 **Corectează/Correct** - Corectează greșelile
   - 🟠 **Clarifică/Clarify** - Simplifică textul
4. **Revizuiește rezultatul**: Apare un diff view cu opțiuni de Accept/Reject
5. **Acceptă sau respinge**: Alege dacă să aplici modificarea

### Context Menu (click-dreapta):

1. Selectează textul dorit
2. Click-dreapta pe selecție
3. Alege una din opțiunile:
   - Reformulate with AI
   - Correct with AI
   - Clarify with AI

### Popup extensie:

- **API Configuration**: Setează cheia OpenAI API
- **Language Preference**: Alege limba (Română/English/Auto)
- **Recent History**: Vezi ultimele modificări
- **Clear History**: Șterge istoricul

## Tehnologii folosite

- **Manifest V3**: Ultima versiune a manifestului Chrome
- **Service Worker**: Background script modern
- **Content Scripts**: Injectare dinamică în pagini
- **Chrome Storage API**: Stocare locală și sincronizată
- **OpenAI API**: GPT-3.5-turbo pentru procesarea textului
- **CSS Modern**: Flexbox, gradients, animations

## Permisiuni

Extensia solicită următoarele permisiuni:

- `activeTab`: Pentru a interacționa cu tab-ul activ
- `storage`: Pentru a salva cheia API și istoricul
- `contextMenus`: Pentru meniul click-dreapta
- `<all_urls>`: Pentru a funcționa pe orice site web

## Confidențialitate

- 🔒 Cheia API este stocată **local** în Chrome Storage
- 🔒 Datele nu sunt trimise către servere terțe (în afară de OpenAI)
- 🔒 Istoricul este stocat doar local
- 🔒 Nu se colectează date de navigare sau personale

## Limitări

- Necesită o cheie validă OpenAI API (cu credit disponibil)
- Procesarea textului depinde de disponibilitatea API-ului OpenAI
- Textele foarte lungi pot fi trunchiate (max 1000 tokeni)

## Depanare

### Butoanele nu apar:
- Reîmprospătează pagina (F5)
- Verifică dacă extensia este activată în `chrome://extensions/`
- Unele site-uri pot bloca scripturile externe

### Eroare "API key not configured":
- Deschide popup-ul extensiei
- Introdu o cheie API validă
- Apasă Save Key

### Eroare de la OpenAI API:
- Verifică dacă cheia API este validă
- Asigură-te că ai credit disponibil în contul OpenAI
- Verifică conexiunea la internet

## Dezvoltare

### Modifică codul:

1. Editează fișierele din folderul extensiei
2. În Chrome, mergi la `chrome://extensions/`
3. Click pe butonul de refresh lângă extensie
4. Testează modificările

### Debug:

- **Content script**: Click-dreapta → Inspect → Console
- **Background script**: chrome://extensions → Inspect views → background page
- **Popup**: Click-dreapta pe popup → Inspect

## Licență

MIT License - liber de utilizat și modificat.

## Contribuție

Contribuțiile sunt binevenite! Te rog să:

1. Creezi un fork al proiectului
2. Creezi un branch pentru feature-ul tău (`git checkout -b feature/AmazingFeature`)
3. Commit la modificări (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschizi un Pull Request

---

**Autor**: Writing Assistant Team  
**Versiune**: 1.0.0  
**Data**: 2024
