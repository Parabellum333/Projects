# TikTok Live Overlay pentru OBS

Un sistem complet de overlay interactiv pentru TikTok Live care rulează în OBS Studio. Include jocuri interactive, sondaje, animații pentru donații și urmărire în timp real a interacțiunilor.

## 🎯 Funcționalități

- **Conectare la TikTok Live API** - Monitorizare chat, cadouri, like-uri, urmăritori
- **Jocuri Interactive**:
  - 🎯 **Trivia** - Întrebări cu răspunsuri multiple
  - ⭐ **Click pe Stea** - Competiție de click-uri rapide
- **📊 Sondaje** - Create la cererea streamerului
- **🎁 Animații Donații** - Notificări vizuale pentru cadouri
- **💬 Chat Live** - Afișare mesaje în timp real
- **👤 Urmăritori Noi** - Notificări pentru noi followeri
- **🔄 WebSocket** - Comunicare în timp real între backend și overlay

## 📁 Structura Proiectului

```
tiktok-live-overlay/
├── public/
│   ├── index.html      # Overlay HTML pentru OBS
│   ├── styles.css      # Stiluri și animații CSS
│   └── overlay.js      # Logică client JavaScript
├── src/
│   └── server.js       # Backend Node.js + WebSocket
├── .env.example        # Exemplu variabile de mediu
├── package.json        # Dependențe Node.js
└── README.md           # Acest fișier
```

## 🚀 Instalare

### 1. Clonează sau descarcă proiectul

```bash
cd tiktok-live-overlay
```

### 2. Instalează dependențele

```bash
npm install
```

### 3. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și editează-l:

```bash
cp .env.example .env
```

Editează `.env`:

```env
# TikTok Username pentru live stream (opțional pentru demo)
TIKTOK_USERNAME=numele_tau_de_utilizator

# Porturi
PORT=3000
WS_PORT=8080
```

## ▶️ Pornire

### Mod Normal (cu TikTok Live)

```bash
npm start
```

### Mod Development (auto-reload)

```bash
npm run dev
```

Serverul va porni pe:
- **HTTP**: http://localhost:3000
- **WebSocket**: ws://localhost:8080

## 🔧 Configurare în OBS

### Pasul 1: Adaugă Browser Source

1. Deschide OBS Studio
2. În secțiunea "Sources", apasă `+`
3. Selectează **"Browser"**
4. Numește-l "TikTok Overlay"

### Pasul 2: Configurează URL-ul

În proprietățile Browser Source:

- **URL**: `http://localhost:3000/index.html`
- **Width**: `1920`
- **Height**: `1080`
- **FPS**: `60`
- ✅ Bifează **"Shutdown source when not visible"**
- ✅ Bifează **"Refresh browser when scene becomes active"**

### Pasul 3: Aranjează Overlay-ul

- Asigură-te că overlay-ul este deasupra camerei/webcam-ului
- Poziționează-l sub alte elemente grafice importante

## 🎮 Control Jocuri și Interacțiuni

### Tastatură (Shortcuts în Browser)

Apasă tastele următoare când fereastra overlay este activă:

- **Ctrl + 1**: Pornește joc Trivia
- **Ctrl + 2**: Pornește Sondaj
- **Ctrl + 3**: Pornește joc "Click pe Stea"
- **Ctrl + 4**: Termină jocul curent

### API Endpoints

Poți controla overlay-ul prin API HTTP:

#### Start Trivia
```bash
curl -X POST http://localhost:3000/api/game/trivia/start \
  -H "Content-Type: application/json" \
  -d '{"question": "Care este capitala Franței?"}'
```

#### Start Sondaj
```bash
curl -X POST http://localhost:3000/api/game/poll/start \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Care este culoarea ta preferată?",
    "options": ["Roșu", "Albastru", "Verde", "Galben"]
  }'
```

#### Start Click Game
```bash
curl -X POST http://localhost:3000/api/game/click/start \
  -H "Content-Type: application/json"
```

#### End Game
```bash
curl -X POST http://localhost:3000/api/game/end \
  -H "Content-Type: application/json"
```

## 🎨 Personalizare

### Culori și Temă

Editează `public/styles.css` pentru a schimba:

- Culorile principale (implicit: #fe2c55 - TikTok red)
- Transparența fundalului
- Mărimile fonturilor
- Animațiile

### Poziționare Elementelor

În `public/styles.css`, modifică pozițiile absolute:

```css
#chat-container {
    bottom: 20px;
    left: 20px;
}

#gift-container {
    top: 20px;
    right: 20px;
}
```

## 🧪 Mod Demo

Dacă nu introduci un username de TikTok, sistemul rulează în **mod demo**:

- Simulează mesaje chat aleatorii
- Poți testa toate jocurile manual
- Ideal pentru testare și dezvoltare

## 🛠️ Depanare

### Overlay-ul nu se încarcă în OBS

1. Verifică dacă serverul rulează: `http://localhost:3000`
2. În OBS, dă click dreapta pe Browser Source → **Refresh**
3. Verifică consola browser-ului (Interact) pentru erori

### WebSocket nu se conectează

1. Verifică dacă portul 8080 este disponibil
2. Asigură-te că firewall-ul nu blochează conexiunea
3. Restart serverul: `npm start`

### TikTok Live nu se conectează

1. Verifică username-ul în `.env`
2. Asigură-te că ai un live stream activ pe TikTok
3. Unele funcționalități necesită API key

## 📦 Dependințe

- **Node.js** v16+
- **express** - Server web
- **ws** - WebSocket server
- **tiktok-live-connector** - Conectare TikTok Live API
- **dotenv** - Variabile de mediu

## 🔐 Securitate

⚠️ **Atenție**: Acest overlay este destinat utilizării locale în OBS. Nu expune serverul pe internet fără protecție suplimentară!

Pentru utilizare în producție:
- Activează autentificare
- Folosește HTTPS
- Rate limiting pe API endpoints

## 📝 License

MIT License - Poți folosi și modifica liber pentru proiectele tale.

## 🤝 Contribuții

Contribuțiile sunt bine venite! Deschide un issue sau pull request pentru:
- Bug fixes
- Funcționalități noi
- Îmbunătățiri UI/UX

## 📞 Support

Pentru probleme sau întrebări:
1. Verifică secțiunea de Depanare
2. Creează un issue pe GitHub
3. Consultă documentația TikTok Live Connector

---

**Distractie plăcută la streaming!** 🎥✨
