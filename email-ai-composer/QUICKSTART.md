# 🚀 Ghid Rapid de Start

## Pasul 1: Configurează Backend-ul

```bash
cd email-ai-composer/backend

# Instalează dependințele
npm install

# Copiază fișierul .env
cp ../.env.example .env

# ⚠️ EDITĂRIEAZĂ .env și adaugă cheia ta OpenAI:
# OPENAI_API_KEY=sk-xxxxxxxxxxxxxxx

# Inițializează baza de date
npm run init-db

# Pornește serverul
npm start
```

Serverul ar trebui să afișeze:
```
🚀 Email AI Composer Backend
📍 Server running on http://localhost:3000
```

## Pasul 2: Instalează Extensia în Chrome

1. Deschide Chrome
2. Mergi la `chrome://extensions/`
3. Activează **"Developer mode"** (switch în dreapta sus)
4. Click pe **"Load unpacked"**
5. Selectează folderul `email-ai-composer/extension`

## Pasul 3: Testează Extensia

1. Deschide [Gmail](https://mail.google.com)
2. Click pe butonul **"Compune"**
3. Caută butonul **"🤖 Scrie cu AI"** în toolbar
4. Completează subiectul și punctele cheie
5. Click pe "Generează variante"
6. Alege varianta preferată și click "Inserează"

## ✅ Verificare

- [ ] Backend-ul rulează pe portul 3000
- [ ] Extensia este încărcată în Chrome
- [ ] Butonul "Scrie cu AI" apare în Gmail
- [ ] Poți genera emailuri cu AI

## ❌ Probleme Comune

### Eroare: "Backend indisponibil"
- Asigură-te că serverul backend rulează
- Verifică dacă portul 3000 nu este blocat

### Eroare: "API Key invalid"
- Verifică fișierul `.env` din backend
- Asigură-te că ai o cheie OpenAI validă

### Butonul nu apare în Gmail
- Reîncarcă pagina Gmail (F5)
- Verifică consolele browserului (F12)

---

Pentru mai multe detalii, vezi [README.md](README.md)
