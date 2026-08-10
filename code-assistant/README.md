# Code Assistant - Aplicație Web pentru Asistență Cod

O aplicație web modernă care utilizează OpenAI API pentru a ajuta dezvoltatorii să scrie, debugheze și înțeleagă codul mai eficient.

## 🚀 Funcționalități

- **Completează Cod**: Generează cod automat pe baza unui prompt și a limbajului selectat
- **Debughează Cod**: Identifică erorile din cod și oferă versiuni corectate
- **Explică Cod**: Oferă explicații în limbaj simplu pentru orice fragment de cod
- **Suport Multi-Limbaj**: JavaScript, Python, Java, C++
- **Istoric**: Dashboard cu istoricul tuturor acțiunilor efectuate
- **Interfață Modernă**: UI responsive și intuitiv în limba română

## 📋 Cerințe

- Node.js (versiunea 16 sau mai mare)
- npm sau yarn
- Cheie API OpenAI validă
- SQLite (inclus în dependențe)

## 🛠️ Instalare

1. **Clonează repository-ul** (sau navighează în directorul proiectului):
```bash
cd code-assistant
```

2. **Instalează dependențele**:
```bash
npm install
```

3. **Configurează variabilele de mediu**:
```bash
cp .env.example .env
```

4. **Editează fișierul `.env`** și adaugă cheia ta OpenAI:
```
OPENAI_API_KEY=sk-your-actual-api-key-here
PORT=3000
SESSION_SECRET=a-random-secret-string-here
```

5. **Pornește aplicația**:
```bash
npm start
```

Sau pentru development cu auto-reload:
```bash
npm run dev
```

6. **Accesează aplicația** în browser:
```
http://localhost:3000
```

## 📁 Structura Proiectului

```
code-assistant/
├── app.js                 # Fișierul principal al aplicației
├── package.json           # Dependențe și configurație npm
├── .env.example          # Exemplu variabile de mediu
├── README.md             # Documentație
├── database/
│   └── db.js            # Configurare bază de date SQLite
├── routes/
│   └── index.js         # Rute API și logică backend
├── services/
│   └── openaiService.js # Integrare OpenAI API
├── views/
│   └── index.ejs        # Template principal frontend
├── public/
│   ├── css/
│   │   └── style.css    # Stiluri CSS
│   └── js/
│       └── app.js       # Logică frontend JavaScript
└── config/              # Configurări opționale
```

## 🔌 API Endpoints

### POST /complete
Completează cod pe baza unui prompt.

**Body:**
```json
{
  "prompt": "Creează o funcție care calculează factorialul",
  "language": "JavaScript",
  "existingCode": "function factorial(n) {"
}
```

### POST /debug
Debughează cod și identifică erori.

**Body:**
```json
{
  "code": "function test() { console.log('hello' }",
  "language": "JavaScript"
}
```

### POST /explain
Explică cod în limbaj simplu.

**Body:**
```json
{
  "code": "const arr = [1, 2, 3]; arr.map(x => x * 2);",
  "language": "JavaScript"
}
```

### GET /history/:id
Obține detalii despre un element din istoric.

### DELETE /history/:id
Șterge un element din istoric.

### DELETE /history
Șterge tot istoricul.

## 💡 Exemple de Utilizare

### 1. Generare Cod
```
Prompt: "Creează o funcție recursive pentru calculul Fibonacci"
Limbaj: Python
```

### 2. Debugging
```
Cod: 
def calculate_average(numbers)
    total = sum(numbers)
    return total / len(number)

Limbaj: Python
```

### 3. Explicare Cod
```
Cod:
const debounce = (fn, delay) => {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), delay);
  };
};

Limbaj: JavaScript
```

## 🔒 Securitate

- Nu expune niciodată cheia OpenAI în codul frontend
- Folosește variabile de mediu pentru date sensibile
- Schimbă `SESSION_SECRET` în producție cu o valoare unică
- Implementează rate limiting în producție

## 🎨 Personalizare

Poți personaliza aspectul aplicației modificând:
- Culorile în `/public/css/style.css`
- Textele în `/views/index.ejs`
- Modelele AI în `/services/openaiService.js`

## 🐛 Depanare

**Eroare: "Failed to complete code"**
- Verifică dacă ai setat corect `OPENAI_API_KEY` în `.env`
- Asigură-te că ai credit suficient în contul OpenAI
- Verifică logs-urile consolei pentru erori specifice

**Eroare: "Database not found"**
- Baza de date se creează automat la prima rulare
- Asigură-te că directorul `database/` are permisiuni de scriere

**Eroare: "Port already in use"**
- Schimbă portul în `.env` sau oprește alte procese pe portul 3000

## 📝 License

MIT License - liber de utilizat și modificat.

## 🤝 Contribuție

Contribuțiile sunt binevenite! Te rog să:
1. Fork-uri proiectul
2. Creezi un branch pentru feature-ul tău
3. Faci commit la schimbări
4. Deschizi un Pull Request

## 📞 Suport

Pentru întrebări sau probleme, deschide un issue în repository.

---

**Creat cu ❤️ folosind OpenAI API, Node.js, Express, EJS și SQLite**
