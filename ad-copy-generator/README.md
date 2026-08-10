# Ad Copy Generator with A/B Testing

O aplicație web pentru generarea de ad copy folosind OpenAI API, cu funcționalități de A/B testing pentru a identifica variantele câștigătoare.

## 🚀 Funcționalități

- **Generare AI**: Creează 10-20 de variante de headline și description folosind OpenAI GPT-4
- **Suport Multi-Platformă**: Google Ads și Meta (Facebook/Instagram)
- **A/B Testing**: Track-uiște performanța fiecărei variante (impresii, click-uri, conversii)
- **Determinare Câștigător**: Identifică automat varianta cu cea mai bună rată de conversie
- **Stocare SQLite**: Toate datele sunt salvate local într-o bază de date SQLite
- **Interfață Modernă**: UI responsive construit cu EJS și CSS

## 📁 Structura Proiectului

```
ad-copy-generator/
├── app.js                 # Entry point al aplicației
├── package.json           # Dependențe și configurație
├── .env.example          # Template pentru variabile de mediu
├── models/
│   └── database.js       # Configurație SQLite și schema bazei de date
├── routes/
│   ├── index.js          # Route pentru homepage și generare
│   └── campaigns.js      # Route pentru managementul campaniilor
├── services/
│   └── openaiService.js  # Serviciu pentru integrarea OpenAI API
├── views/
│   ├── layouts/
│   │   └── main.ejs      # Layout principal
│   ├── index.ejs         # Homepage cu form și lista campaniilor
│   ├── campaign.ejs      # Detalii campanie și variante
│   ├── results.ejs       # Rezultate după generare
│   └── error.ejs         # Pagină de eroare
└── public/
    └── css/
        └── style.css     # Stiluri CSS
```

## 🛠️ Instalare

### 1. Clone și instalare dependențe

```bash
cd ad-copy-generator
npm install
```

### 2. Configurare variabile de mediu

Copiază fișierul `.env.example` în `.env` și completează cu cheia ta OpenAI:

```bash
cp .env.example .env
```

Editează `.env`:
```env
OPENAI_API_KEY=sk-your-actual-openai-api-key-here
PORT=3000
```

### 3. Pornire aplicație

```bash
# Development mode (cu auto-reload)
npm run dev

# Production mode
npm start
```

Aplicația va fi disponibilă la: **http://localhost:3000**

## 📖 Utilizare

### 1. Creare Campanie Nouă

1. Completează formularul de pe homepage:
   - **Product/Service Name**: Numele produsului sau serviciului
   - **Target Audience**: Descrierea publicului țintă
   - **Platform**: Alege Google Ads sau Meta

2. Apasă "Generate Ad Variants"

3. OpenAI va genera 10-20 de combinații unice de headline și description

### 2. Track-uiște Performanța

Pentru fiecare variantă:
1. Apasă "Update Metrics"
2. Introdu datele de performanță:
   - **Impressions**: Numărul de afișări
   - **Clicks**: Numărul de click-uri
   - **Conversions**: Numărul de conversii

3. Aplicația calculează automat:
   - **CTR** (Click-Through Rate): `(clicks / impressions) * 100`
   - **Conversion Rate**: `(conversions / clicks) * 100`

### 3. Determinare Câștigător

1. Accesează pagina unei campanii
2. Apasă butonul "🏆 Determine Winner"
3. Sistemul va analiza toate variantele cu minim 100 impresii
4. Varianta cu cea mai bună rată de conversie este marcată ca câștigătoare

## 💾 Baza de Date

Aplicația folosește SQLite cu următoarele tabele:

### `campaigns`
- `id`: Primary key
- `product_name`: Numele produsului
- `target_audience`: Publicul țintă
- `platform`: Google Ads sau Meta
- `created_at`: Data creării

### `ad_variants`
- `id`: Primary key
- `campaign_id`: Foreign key către campaigns
- `headline`: Textul headline-ului
- `description`: Textul descrierii
- `clicks`, `impressions`, `conversions`: Metrici de performanță
- `is_winner`: Boolean pentru varianta câștigătoare

### `performance_logs`
- `id`: Primary key
- `variant_id`: Foreign key către ad_variants
- `clicks`, `impressions`, `conversions`: Snapshot al metricilor
- `logged_at`: Data log-ului

## 🔌 API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Homepage cu form și lista campaniilor |
| POST | `/generate` | Generează ad copy nou |
| GET | `/campaigns/:id` | Detalii campanie și variante |
| POST | `/campaigns/variant/:id/performance` | Update metrici variantă |
| POST | `/campaigns/:id/determine-winner` | Determină varianta câștigătoare |
| DELETE | `/campaigns/:id` | Șterge o campanie |

## ⚙️ Cerințe Tehnice

- **Node.js**: v16+ recomandat
- **OpenAI API Key**: Necesar pentru generarea conținutului

## 🔑 Dependințe

```json
{
  "express": "^4.18.2",
  "ejs": "^3.1.9",
  "better-sqlite3": "^9.2.2",
  "openai": "^4.20.1",
  "dotenv": "^16.3.1",
  "body-parser": "^1.20.2",
  "method-override": "^3.0.0"
}
```

## 🎯 Best Practices

### Pentru Google Ads:
- Headlines: Maxim 30 caractere
- Descriptions: Maxim 90 caractere
- Focus pe cuvinte cheie și intenția de căutare

### Pentru Meta Ads:
- Headlines: Maxim 40 caractere, atractive
- Descriptions: Pot fi mai lungi, storytelling
- Include emoji-uri când e relevant

## 📝 License

MIT License - liber de utilizat pentru proiecte personale și comerciale.

## 🤝 Contribuție

Sent free to contribui cu îmbunătățiri sau raportare de bug-uri!

---

**Creat cu ❤️ folosind Node.js, Express, și OpenAI**
