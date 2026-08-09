# Tab Manager Pro - Extensie Chrome

O extensie Chrome modernă pentru gestionarea eficientă a tab-urilor, care vă permite să salvați sesiuni, să grupați tab-uri pe proiecte și să restaurați sesiuni anterioare.

## 🚀 Funcționalități

### Gestionare Sesiuni
- **Salvare sesiuni**: Salvează toate tab-urile curente din fereastra activă într-o sesiune numită
- **Restaurare sesiuni**: Deschide automat toate tab-urile dintr-o sesiune salvată anterior
- **Ștergere sesiuni**: Elimină sesiunile care nu mai sunt necesare

### Gestionare Proiecte
- **Creare proiecte**: Organizează tab-urile pe proiecte personalizate
- **Adăugare tab-uri**: Adaugă tab-uri individuale la proiecte existente
- **Deschidere toate tab-urile**: Deschide simultan toate tab-urile asociate unui proiect
- **Închidere toate tab-urile**: Închide rapid toate tab-urile dintr-un proiect
- **Eliminare tab-uri**: Scoate tab-uri individuale din proiecte
- **Ștergere proiecte**: Elimină proiecte complete cu toate tab-urile asociate

## 📁 Structura Extensiei

```
tab-manager-extension/
├── manifest.json          # Configurația extensiei (Manifest V3)
├── popup.html             # Interfața principală a extensiei
├── icons/                 # Iconițe pentru extensie
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── scripts/
│   ├── background.js      # Service worker pentru logica de fundal
│   └── popup.js           # Logica interfeței popup
├── styles/
│   └── popup.css          # Stiluri CSS pentru popup
└── README.md              # Documentație
```

## 🔧 Tehnologii Utilizate

- **Chrome Extensions Manifest V3** - Cea mai recentă versiune a API-ului de extensii Chrome
- **Chrome Tabs API** - Pentru manipularea tab-urilor browser-ului
- **Chrome Storage API** - Pentru stocarea persistentă a datelor (sesiuni și proiecte)
- **HTML5, CSS3, JavaScript ES6+** - Pentru interfață și logică

## 📦 Instalare

### Pasul 1: Descărcare
Descărcați sau clonați acest repository în calculatorul dumneavoastră.

### Pasul 2: Deschideți Chrome Extensions
1. Deschideți Google Chrome
2. Navigați la `chrome://extensions/`
3. Activați **"Developer mode"** (Mod dezvoltator) din colțul din dreapta sus

### Pasul 3: Încărcare Extensie
1. Faceți clic pe butonul **"Load unpacked"** (Încarcă decomprimat)
2. Selectați folderul `tab-manager-extension`
3. Extensia va fi instalată și veți vedea iconița în bara de extensii

## 💡 Utilizare

### Salvarea unei Sesiuni
1. Faceți clic pe iconița extensiei în bara Chrome
2. Apăsați butonul **"💾 Salvează Sesiunea Curentă"**
3. Introduceți un nume pentru sesiune
4. Confirmați apăsând **"Salvează"**

### Restaurarea unei Sesiuni
1. Deschideți popup-ul extensiei
2. Găsiți sesiunea dorită în secțiunea **"Sesiuni"**
3. Faceți clic pe **"🔄 Restaurează"**
4. Toate tab-urile vor fi deschise automat

### Crearea unui Proiect
1. În secțiunea **"Proiecte"**, introduceți numele proiectului
2. Faceți clic pe **"➕ Creează"**

### Adăugarea Tab-urilor la un Proiect
> Notă: Această funcționalitate poate fi accesată prin context menu sau adăugând un buton în popup pentru tab-ul curent.

### Deschiderea/Închiderea Tab-urilor din Proiect
1. Găsiți proiectul în lista de proiecte
2. Pentru a deschide toate tab-urile: **"📂 Deschide toate"**
3. Pentru a închide toate tab-urile: **"❌ Închide toate"**

## 🔐 Permisiuni

Extensia solicită următoarele permisiuni:
- **tabs** - Pentru a gestiona tab-urile browser-ului (salvare, restaurare, închidere)
- **storage** - Pentru a stoca sesiunile și proiectele local

Aceste permisiuni sunt minime și necesare pentru funcționarea corectă a extensiei.

## 🛠️ Dezvoltare

### Modificare Cod
Toate fișierele sursă se află în folderul `tab-manager-extension`. Puteți modifica:
- `popup.html` - Pentru schimbări la interfață
- `popup.js` - Pentru logica interfeței
- `background.js` - Pentru logica de fundal și API calls
- `popup.css` - Pentru stilizare

### Reîncărcare Extensie
După modificări:
1. Mergeți la `chrome://extensions/`
2. Faceți clic pe butonul de reîncărcare (🔄) al extensiei
3. Testați modificările

## 📝 Note Importante

- Datele sunt stocate local folosind `chrome.storage.local`
- Sesiunile și proiectele persistă între sesiunile browser-ului
- Extensia funcționează doar în Google Chrome și browsere compatibile Chromium

## 🐛 Depanare

### Extensia nu apare în bara de instrumente
- Verificați dacă ați activat "Developer mode"
- Asigurați-vă că folderul este încărcat corect
- Reîncărcați extensia din `chrome://extensions/`

### Sesiunile nu se salvează
- Verificați consola pentru erori (F12 → Console)
- Asigurați-vă că aveți permisiunile necesare
- Încercați să reîncărcați extensia

### Tab-urile nu se restaurează corect
- Unele URL-uri pot fi blocate de politicile browser-ului
- Verificați dacă tab-urile originale există în sesiunea salvată

## 📄 Licență

Acest proiect este open-source și poate fi folosit și modificat liber.

## 👨‍💻 Contribuții

Contribuțiile sunt binevenite! Pentru a contribui:
1. Fork repository-ul
2. Creați un branch pentru feature-ul dumneavoastră
3. Commit schimbările
4. Push către branch
5. Deschideți un Pull Request

---

**Distracție plăcută gestionându-vă tab-urile!** 🎉
