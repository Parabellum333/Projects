# 🎙️ Meeting Recorder & Summarizer - Extensie Chrome

O extensie Chrome pentru înregistrarea și rezumarea automată a întâlnirilor pe **Zoom**, **Google Meet** și **Microsoft Teams** folosind inteligența artificială.

## ✨ Funcționalități

- **🎯 Detectare automată a platformei**: Zoom, Google Meet, Microsoft Teams
- **🔴 Înregistrare audio**: Folosind MediaRecorder API cu calitate optimizată
- **📝 Transcriere automată**: Integrare cu OpenAI Whisper API
- **📊 Rezumat AI**: Generare rezumat structurat cu GPT-4
- **💾 Stocare locală**: Toate datele rămân în browserul tău
- **📈 Dashboard complet**: Istoric, statistici și export date
- **🔒 Confidențialitate**: Cheia API este stocată local, nu pe servere externe

## 🚀 Instalare

### 1. Descarcă sau clonează repository-ul

```bash
git clone <repository-url>
cd meeting-recorder-extension
```

### 2. Încarcă extensia în Chrome

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **"Developer mode"** (colțul din dreapta sus)
3. Click pe **"Load unpacked"**
4. Selectează folderul `meeting-recorder-extension`

### 3. Configurează cheia API OpenAI

1. Click pe iconița extensiei în bara de instrumente
2. Deschide secțiunea **"Configurare API OpenAI"**
3. Introdu cheia ta API de la [platform.openai.com](https://platform.openai.com/api-keys)
4. Click **"Salvează"**

## 📖 Utilizare

### Începe o înregistrare

1. Navighează la o întâlnire pe **Zoom**, **Google Meet** sau **Teams**
2. Click pe iconița extensiei
3. Apasă butonul **"Începe Înregistrarea"**
4. Permite accesul la audio când ești întrebat
5. La final, apasă **"Oprește Înregistrarea"**

### Procesare automată

După oprirea înregistrării:
- Audio-ul este procesat local
- Este trimis către **Whisper API** pentru transcriere
- Transcrierea este analizată de **GPT-4** pentru generarea rezumatului
- Rezultatele sunt salvate în istoric

### Dashboard

Accesează dashboard-ul făcând click pe **"Deschide Dashboard"** pentru a:
- Vizualiza toate întâlnirile înregistrate
- Căuta în transcrieri
- Filtra după platformă
- Vizualiza statistici detaliate
- Exporta datele

## 📁 Structura Proiectului

```
meeting-recorder-extension/
├── manifest.json              # Configurație extensie (Manifest V3)
├── background/
│   ├── service-worker.js      # Service worker principal
│   └── utils/
│       ├── recorder.js        # Detectare platformă
│       ├── openai.js          # API calls (Whisper, GPT)
│       └── storage.js         # Gestionare storage local
├── content/
│   └── content-script.js      # Script injectat în pagini
├── popup/
│   ├── popup.html             # Interfață popup
│   ├── popup.css              # Stiluri popup
│   └── popup.js               # Logică popup
├── dashboard/
│   ├── dashboard.html         # Interfață dashboard
│   ├── dashboard.css          # Stiluri dashboard
│   └── dashboard.js           # Logică dashboard
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── README.md                  # Acest fișier
└── .env.example               # Exemplu configurare
```

## 🔧 Configurare

### Variabile de mediu (opțional)

Copiază `.env.example` într-un fișier `.env` și completează:

```bash
OPENAI_API_KEY=sk-your-api-key-here
```

### Permisiuni necesare

Extensia solicită următoarele permisiuni:
- `activeTab` - Pentru a detecta platforma curentă
- `storage` - Pentru a salva setările și înregistrările
- `scripting` - Pentru a injecta content script
- `tabs` - Pentru a gestiona tab-urile active

## 🔐 Confidențialitate și Securitate

- **Cheia API OpenAI** este stocată în `chrome.storage.sync`, criptat de browser
- **Înregistrările audio** sunt stocate local în `chrome.storage.local`
- **Nicio dată nu este trimisă** către servere terțe, cu excepția API-urilor OpenAI
- **Poți șterge toate datele** oricând din dashboard

## 🛠️ Tehnologii Folosite

| Tehnologie | Scop |
|------------|------|
| Manifest V3 | Standard Chrome Extensions |
| MediaRecorder API | Capturare audio |
| OpenAI Whisper | Transcriere audio → text |
| OpenAI GPT-4 | Generare rezumat |
| Chrome Storage API | Stocare locală |

## ⚠️ Limitări cunoscute

1. **Durata înregistrării**: Depinde de spațiul disponibil în storage-ul browserului
2. **Calitatea audio**: Poate varia în funcție de conexiunea la internet și dispozitiv
3. **Limba**: Optimizat pentru limba română, dar suportă și alte limbi
4. **Platforme**: Doar Zoom, Google Meet și Microsoft Teams sunt suportate oficial

## 🐛 Depanare

### Înregistrarea nu pornește
- Verifică dacă ai permis accesul la microfon/audio
- Asigură-te că ești pe o pagină suportată (Zoom, Meet, Teams)
- Restartează browserul

### Eroare la transcriere
- Verifică dacă cheia API este validă
- Asigură-te că ai credit suficient în contul OpenAI
- Verifică conexiunea la internet

### Datele dispar după restart
- Verifică dacă nu ai șters cache-ul browserului
- Exportă periodic datele folosind funcția de export

## 📝 Note Importante

- Această extensie este destinată uzului personal
- Respectă întotdeauna confidențialitatea participanților la întâlniri
- Obține consimțământul înainte de a înregistra întâlniri cu alte persoane

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rog să:
1. Fork-urizi repository-ul
2. Creezi un branch pentru feature-ul tău
3. Trimite un pull request

## 📄 Licență

Acest proiect este distribuit sub licența MIT.

## 📞 Suport

Pentru întrebări sau probleme:
- Deschide un issue în repository
- Contactează dezvoltatorul

---

**Creat cu ❤️ pentru productivitate în întâlniri**
