# 🚀 Marketing & Ads Platform

Platformă completă de Marketing & Ads cu 10 funcționalități AI integrate pentru gestionarea campaniilor publicitare pe Google Ads, Meta Ads și TikTok.

## 📋 Funcționalități

### 1. **Campaign Performance Auditor** 🔍
- Audit automat al performanței campaniilor Google Ads și Meta Ads
- Analiză detaliată a metricilor cheie (ROAS, CTR, CPC, Conversii)
- Generare rapoarte PDF cu recomandări acționabile
- Identificare puncte forte și slabe în strategiile de advertising

### 2. **Omnichannel AI Agent** 🤖
- Chatbot inteligent care execută comenzi pentru campanii multi-platform
- Integrare cu Google Ads, Meta Ads, TikTok API
- Creare, modificare și optimizare automată a campaniilor
- Răspunsuri contextuale bazate pe datele campaign-urilor

### 3. **Brand Voice Guardian** 🛡️
- Verificare automată a conformității textelor cu tonul brandului
- Analiză consistență messaging across all channels
- Score de conformitate și sugestii de îmbunătățire
- Suport pentru multiple branduri simultan

### 4. **AI-Slop Detector & Humanizer** ✨
- Detectare conținut generat de AI (text generic, robotic)
- Transformare conținut AI în text natural și uman
- Păstrare mesaj original cu ton autentic
- Ideal pentru content marketing și social media

### 5. **Influencer Discovery & Outreach** 🌟
- Descoperire influenceri relevanți pe niche și platformă
- Generare profiluri detaliate cu metrics de engagement
- Creare mesaje personalizate de outreach
- Tracking status colaborări și follow-up automat

### 6. **Creative Assembly Line Builder** 🎨
- Planificare completă a procesului creativ
- Generare concepte creative (3-5 idei per campaign)
- Definire asset-uri necesare și timeline producție
- Adaptare content pentru fiecare platformă

### 7. **AI Ad Copy Generator** ✍️
- Generare 10-20 variante de headline și description
- Optimizare pentru fiecare platformă (Google, Meta, TikTok)
- Grupare în A/B test groups (A, B, C, D, E)
- Multiple unghiuri de abordare și CTAs

### 8. **Predictive Budget Allocator** 💰
- Analiză date istorice de performanță
- Predicție alocare optimă buget pe platforme
- Estimare ROAS și conversii așteptate
- Recomandări bazate pe sezonabilitate și trends

### 9. **Social Media Content Scheduler** 📅
- Programare automată postări la momente optime
- Optimizare timing bazat pe audience insights
- Generare content pentru sloturi goale
- Support pentru Facebook, Instagram, LinkedIn, Twitter

### 10. **Synthetic Signal Filter** 🔒
- Detecție trafic sintetic (botnet-uri, click farms)
- Identificare AI agents în traffic data
- Analiză patterns frauduloase
- Raportare procentaj trafic invalid

## 🏗️ Arhitectură Tehnică

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Bază de date:** SQLite (better-sqlite3)
- **AI:** OpenAI GPT-4 API
- **PDF Generation:** PDFKit
- **Auth:** bcryptjs + express-session

### Frontend
- **Template Engine:** EJS
- **CSS:** Custom + Font Awesome 6
- **JavaScript:** Vanilla ES6+
- **Responsive Design:** Mobile-first approach

### APIs Integrate
- OpenAI API (toate funcționalitățile AI)
- Google Ads API (planificat)
- Meta Graph API (parțial implementat)
- TikTok Business API (planificat)

## 📁 Structura Proiectului

```
marketing-ads-platform/
├── backend/
│   ├── app.js                 # Entry point aplicație
│   ├── routes/
│   │   ├── auth-routes.js     # Autentificare
│   │   ├── dashboard-routes.js
│   │   ├── brand-routes.js
│   │   ├── campaign-routes.js
│   │   ├── ad-copy-routes.js
│   │   ├── influencer-routes.js
│   │   ├── budget-routes.js
│   │   ├── content-routes.js
│   │   ├── audit-routes.js
│   │   ├── agent-routes.js
│   │   └── traffic-routes.js
│   ├── services/
│   │   ├── database-service.js  # Operații DB
│   │   └── ai-service.js        # Funcționalități AI
│   ├── config/
│   └── middleware/
├── frontend/
│   ├── views/
│   │   ├── layouts/
│   │   │   └── main.ejs
│   │   ├── auth/
│   │   │   ├── login.ejs
│   │   │   └── register.ejs
│   │   ├── dashboard/
│   │   │   └── index.ejs
│   │   └── home.ejs
│   └── public/
│       ├── css/
│       │   └── style.css
│       └── js/
│           └── main.js
├── database/
│   └── init-db.js             # Inițializare SQLite
├── reports/                   # Rapoarte PDF generate
├── uploads/                   # Fișiere uploadate
├── .env.example              # Variabile de mediu
├── package.json
└── README.md
```

## 🚀 Instalare și Configurare

### 1. Clonare și Instalare Dependințe

```bash
cd marketing-ads-platform
npm install
```

### 2. Configurare Variabile de Mediu

```bash
cp .env.example .env
```

Editează `.env` cu valorile tale:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_PATH=./database/marketing_platform.db

# Security
SESSION_SECRET=schimba-aceasta-valoare-in-productie
JWT_SECRET=schimba-aceasta-valoare-in-productie

# OpenAI (obligatoriu pentru funcționalitățile AI)
OPENAI_API_KEY=sk-tuoi-key-aici

# Google Ads API (opțional)
GOOGLE_ADS_CLIENT_ID=
GOOGLE_ADS_CLIENT_SECRET=
GOOGLE_ADS_DEVELOPER_TOKEN=
GOOGLE_ADS_REFRESH_TOKEN=

# Meta Ads API (opțional)
META_APP_ID=
META_APP_SECRET=
META_ACCESS_TOKEN=

# TikTok Ads API (opțional)
TIKTOK_CLIENT_KEY=
TIKTOK_CLIENT_SECRET=
TIKTOK_ACCESS_TOKEN=

# Email (pentru influencer outreach)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=email-ul-tau@gmail.com
SMTP_PASS=password-app

# PDF Reports
PDF_REPORTS_DIR=./reports
```

### 3. Inițializare Bază de Date

```bash
npm run init-db
```

### 4. Pornire Aplicație

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Accesează `http://localhost:3000`

## 📖 Utilizare

### Înregistrare și Login

1. Deschide aplicația în browser
2. Click pe "Înregistrează-te"
3. Completează email și parolă
4. Autentifică-te cu credențialele

### Dashboard Overview

După login, vei vedea:
- Statistici generale (branduri, campaigns, influenceri, etc.)
- Acțiuni rapide
- Campaigns recente
- Postări programate

### Utilizare Funcționalități AI

#### 1. Audit Campaign Performance
```
Dashboard → Audit → Selectează Campaign → Run Audit
```
- Va genera analiză completă a performanței
- Download raport PDF disponibil

#### 2. AI Agent Chat
```
Dashboard → AI Agent → Start Chat
```
Exemple de comenzi:
- "Creează o campanie nouă pe Google Ads cu bugetul de $1000"
- "Analizează performanța campaniei X"
- "Optimizează bugetul pentru luna viitoare"

#### 3. Brand Voice Check
```
Dashboard → Ad Copy AI → Check Brand Voice
```
- Introdu textul de verificat
- Selectează brandul
- Primești score și recomandări

#### 4. AI Content Humanizer
```
Dashboard → Ad Copy AI → Humanize Text
```
- Lipește textul detectat ca AI
- Primești versiune humanizată

#### 5. Influencer Discovery
```
Dashboard → Influenceri → Discover
```
- Completează niche și platformă
- Definește criteria (followers, engagement)
- Generează liste de influenceri

#### 6. Creative Plan Builder
```
Dashboard → Ad Copy AI → Creative Plan
```
- Introdu informații brand
- Definește obiective campaign
- Primești plan creativ complet

#### 7. Ad Copy Generator
```
Dashboard → Ad Copy AI → Generate
```
- Completează info produs/serviciu
- Selectează platformă
- Alege număr variante (10-20)
- Generează copy variations

#### 8. Budget Allocator
```
Dashboard → Buget AI → Predict
```
- Introdu date istorice
- Setează buget total
- Primești alocare optimizată

#### 9. Content Scheduler
```
Dashboard → Content Scheduler → Schedule
```
- Selectează platformă și tip content
- Setează data/ora programare
- Generează content automat (opțional)

#### 10. Traffic Filter
```
Dashboard → Traffic Filter → Analyze
```
- Introdu date trafic campaign
- Detectează bot traffic și synthetic signals
- Primești raport detaliat

## 🔑 Endpoint-uri API

### Auth
- `POST /register` - Înregistrare user
- `POST /login` - Login
- `GET /logout` - Logout

### Brands
- `GET /api/brands` - Listă branduri
- `POST /api/brands` - Creare brand
- `GET /api/brands/:id` - Detalii brand
- `PUT /api/brands/:id` - Update brand

### Campaigns
- `GET /api/campaigns` - Listă campaigns
- `POST /api/campaigns` - Creare campaign
- `GET /api/campaigns/:id` - Detalii campaign
- `PUT /api/campaigns/:id` - Update campaign
- `POST /api/campaigns/:id/audit` - Audit campaign
- `POST /api/campaigns/:id/analyze-traffic` - Analiză trafic

### Ad Copy AI
- `POST /api/ad-copy/generate` - Generare ad copy
- `POST /api/ad-copy/check-voice` - Verificare brand voice
- `POST /api/ad-copy/humanize` - Humanizare text AI
- `POST /api/ad-copy/creative-plan` - Plan creativ

### Influencers
- `GET /api/influencers` - Listă influenceri
- `POST /api/influencers/discover` - Descoperire influenceri
- `POST /api/influencers` - Adăugare manuală
- `POST /api/influencers/:id/outreach` - Generare mesaj outreach

### Budget
- `GET /api/budget` - Istoric alocări
- `POST /api/budget/predict` - Predicție alocare buget

### Content
- `GET /api/content/schedule` - Content programat
- `POST /api/content/schedule` - Programează postare
- `POST /api/content/optimize-schedule` - Optimizează schedule

### Audit
- `GET /api/audit/reports` - Rapoarte audit
- `POST /api/audit/campaign/:id` - Rulează audit
- `GET /api/audit/reports/:id/download` - Download PDF

### AI Agent
- `POST /api/agent/chat/start` - Start sesiune chat
- `POST /api/agent/chat/:sessionId/message` - Trimite mesaj
- `GET /api/agent/chat/:sessionId/history` - Istoric chat

### Traffic
- `POST /api/traffic/analyze/:campaignId` - Analiză trafic
- `GET /api/traffic/history/:campaignId` - Istoric analize
- `GET /api/traffic/summary` - Sumar trafic synthetic

## 🔐 Securitate

- Hash parole cu bcryptjs (salt rounds: 10)
- Session-based authentication
- HTTPS recomandat în production
- Rate limiting configurabil
- Input validation pe toate endpoint-urile
- SQL injection prevention (parameterized queries)

## 📊 Baza de Date

Tabele SQLite create automat:
- `users` - Useri și autentificare
- `brands` - Informații branduri
- `campaigns` - Campanii publicitare
- `ads` - Anunțuri individuale
- `influencers` - Influenceri și outreach
- `content_schedule` - Postări programate
- `budget_allocations` - Alocări buget
- `traffic_analysis` - Analize trafic
- `audit_reports` - Rapoarte audit
- `chat_sessions` - Sesiuni AI agent
- `api_logs` - Loguri API calls

## 🧪 Testing

```bash
# Testare manuală endpoint-uri
curl http://localhost:3000/api/brands \
  -H "Cookie: connect.sid=<session-id>"

# Sau folosește Postman/Insomnia
```

## 📝 License

MIT License - vezi fișierul LICENSE pentru detalii.

## 🤝 Contribuție

1. Fork proiectul
2. Creează branch pentru feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Deschide Pull Request

## 📞 Support

Pentru suport tehnic sau întrebări:
- Deschide issue pe GitHub
- Contactează echipa de development

## 🗺️ Roadmap

- [ ] Integrare completă Google Ads API
- [ ] Integrare completă Meta Ads API  
- [ ] Integrare TikTok Ads API
- [ ] Email automation pentru outreach
- [ ] Webhook support pentru real-time updates
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Team collaboration features
- [ ] White-label options

---

**Dezvoltat cu ❤️ pentru marketeri digitali**
