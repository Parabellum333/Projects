# Grammar Checker Extension

O extensie Chrome pentru corectare gramaticală care detectează automat câmpurile text și oferă sugestii de corectare în timp real.

## 🎯 Funcționalități

- **Detectare automată** a textarea și input-urilor pe orice pagină web
- **Subliniere roșie** a erorilor gramaticale și de ortografie
- **Sugestii de corectare** cu un singur click
- **Suport multiplu API**: LanguageTool (gratuit) sau OpenAI GPT
- **Multi-limbă**: Română, Engleză, Germană, Franceză, Spaniolă, Italiană
- **Verificare în timp real** cu debounce inteligent
- **Meniu contextual** cu opțiuni de corecție rapide

## 📁 Structura Extensiei

```
grammar-checker-extension/
├── manifest.json          # Configurație Chrome Extension v3
├── background.js          # Service worker pentru API calls
├── content.js            # Script injectat în pagini
├── styles.css            # Stiluri pentru markeri și UI
├── popup.html            # Interfață popup extensie
├── popup.js              # Logică popup
├── icons/                # Iconițe extensie
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── lib/                  # Library folder (opțional)
├── .env.example          # Exemplu configurare API
└── README.md            # Acest fișier
```

## 🚀 Instalare

### 1. Clonează sau descarcă extensia

```bash
cd grammar-checker-extension
```

### 2. Creează iconițele (opțional)

Poți folosi orice imagini PNG pentru iconițe:
- `icon16.png` (16x16 px)
- `icon48.png` (48x48 px)  
- `icon128.png` (128x128 px)

Sau generează-le folosind un generator online de favicon.

### 3. Încarcă în Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (colțul dreapta-sus)
3. Click pe **Load unpacked**
4. Selectează folderul `grammar-checker-extension`
5. Extensia va apărea în lista de extensii active

## ⚙️ Configurare

### Folosind LanguageTool (Gratuit - Recomandat)

1. Click pe iconița extensiei în browser
2. La **Provider API**, selectează `LanguageTool (Gratuit)`
3. Alege limba dorită (ex: Română)
4. Click **Salvează Setările**

Nu este necesară nicio cheie API!

### Folosind OpenAI GPT

1. Obține un API key de la [platform.openai.com](https://platform.openai.com/api-keys)
2. Click pe iconița extensiei
3. La **Provider API**, selectează `OpenAI GPT`
4. Introdu cheia ta API în câmpul **OpenAI API Key**
5. Alege limba dorită
6. Click **Salvează Setările**

> ⚠️ **Notă**: OpenAI API este contra cost. Vei fi taxat conform utilizării.

## 📖 Utilizare

### Verificare Automată

1. Navighează pe orice site web cu câmpuri text (Gmail, Google Docs, Facebook, etc.)
2. Începe să tastezi într-un câmp text
3. După 1 secundă de pauză, extensia verifică automat textul
4. Erorile sunt subliniate cu roșu

### Corectare Erori

**Metoda 1 - Click pe eroare:**
1. Click direct pe zona subliniată cu roșu
2. Se deschide un meniu cu sugestii
3. Click pe sugestia dorită pentru aplicare instantanee

**Metoda 2 - Click dreapta:**
1. Click dreapta pe zona cu eroare
2. Selectează din meniul contextual
3. Alege sugestia sau ignoră eroarea

### Verificare Manuală

1. Click pe iconița extensiei
2. Click **Verifică Câmpul Activ**
3. Verifică sugestiile afișate

## 🎛️ Setări Popup

| Setare | Descriere |
|--------|-----------|
| **Activare verificare** | Activează/dezactivează extensia temporar |
| **Provider API** | Alege între LanguageTool sau OpenAI |
| **OpenAI API Key** | Cheia ta API (doar pentru OpenAI) |
| **Limba principală** | Limba în care se face verificarea |

## 🔧 Dezvoltare

### Modificări cod

După modificarea fișierelor:
1. Mergi la `chrome://extensions/`
2. Găsește extensia Grammar Checker
3. Click pe butonul **Reload** (🔄)
4. Reîncarcă pagina web testată

### Debugging

Deschide Developer Tools pe pagina web (F12) și verifică:
- **Console** pentru erori din content.js
- **Service Worker** în `chrome://extensions/` → Details → Inspect views

## 🌐 Limbi Suportate

| Cod | Limbă | LanguageTool | OpenAI |
|-----|-------|--------------|--------|
| ro  | Română | ✅ | ✅ |
| en-US | English (US) | ✅ | ✅ |
| en-GB | English (UK) | ✅ | ✅ |
| de  | Germană | ✅ | ✅ |
| fr  | Franceză | ✅ | ✅ |
| es  | Spaniolă | ✅ | ✅ |
| it  | Italiană | ✅ | ✅ |

## ⚠️ Limitări Cunoscute

1. **Input-uri dinamice**: Unele input-uri încărcate prin AJAX pot necesita reîncărcarea paginii
2. **Shadow DOM**: Elemente în Shadow DOM pot să nu fie detectate
3. **Poziționare markeri**: În unele layout-uri complexe, markerii pot fi ușor deplasați
4. **Rate limiting**: LanguageTool gratuit are limitări de request-uri pe minut

## 🔒 Confidențialitate

- **LanguageTool**: Textul este trimis către api.languagetool.org (servere publice)
- **OpenAI**: Textul este trimis către api.openai.com (servere OpenAI)
- **Nu stocăm** niciun text pe servere proprii
- **Nu accesăm** datele personale sau alte informații de pe pagină

## 📝 Licență

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuții

Contribuțiile sunt binevenite! Te rog să:

1. Fork-ul repo-ului
2. Creează un branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## 🐛 Bug Reports & Feature Requests

Folosește secțiunea de **Issues** de pe GitHub pentru a raporta bug-uri sau a cere funcționalități noi.

## 📫 Contact

Pentru întrebări sau suport: [your-email@example.com]

---

**Grammar Checker v1.0.0** - Creat cu ❤️ pentru o scriere corectă
