# Budget Allocator - Predictive Budget Allocation Application

A web application for predictive budget allocation across advertising channels (Google Ads, Meta, TikTok) using machine learning.

## Features

- **📊 Import Historical Data**: Connect to Google Ads, Meta Ads, and TikTok Ads APIs to import campaign performance data
- **🤖 ML-Powered Predictions**: Train a neural network model using TensorFlow.js to predict optimal budget allocation
- **📈 Interactive Dashboard**: Visualize campaign performance with Chart.js charts and statistics
- **💡 Smart Recommendations**: Get AI-powered recommendations for budget distribution across channels
- **📤 CSV Export**: Export your campaign data for further analysis

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: EJS templates + CSS + Chart.js
- **Database**: SQLite (better-sqlite3)
- **Machine Learning**: TensorFlow.js
- **API Integrations**: Google Ads API, Meta Ads API, TikTok Ads API

## Installation

### Prerequisites

- Node.js v16 or higher
- npm or yarn

### Setup

1. **Clone the repository** (or navigate to the project directory):
```bash
cd budget-allocator
```

2. **Install dependencies**:
```bash
npm install
```

3. **Configure environment variables**:
```bash
cp .env.example .env
```

Edit `.env` with your API credentials:
```env
# Google Ads API Configuration
GOOGLE_ADS_CUSTOMER_ID=your_customer_id
GOOGLE_ADS_DEVELOPER_TOKEN=your_developer_token
GOOGLE_ADS_CLIENT_ID=your_client_id
GOOGLE_ADS_CLIENT_SECRET=your_client_secret
GOOGLE_ADS_REFRESH_TOKEN=your_refresh_token

# Meta Ads API Configuration
META_ACCESS_TOKEN=your_access_token
META_AD_ACCOUNT_ID=your_ad_account_id

# TikTok Ads API Configuration
TIKTOK_ACCESS_TOKEN=your_access_token
TIKTOK_ADVERTISER_ID=your_advertiser_id

# Database
DATABASE_PATH=./data/budget_allocator.db

# Session Secret
SESSION_SECRET=your_session_secret_here

# Port
PORT=3000
```

4. **Start the application**:
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

5. **Open in browser**:
Navigate to `http://localhost:3000`

## Usage Guide

### 1. Import Data

- Navigate to the "Import Data" page
- Click on individual platform buttons or "Import From All Platforms"
- The app will generate sample data if API credentials are not configured
- Minimum 10 records per channel recommended for training

### 2. Train the ML Model

- Go to the Dashboard
- Click "Train Model" button
- Wait for training to complete (usually a few seconds)
- Model status will update to "Trained & Ready"

### 3. Make Predictions

- Navigate to the "Predictions" page
- Enter your total budget amount
- Click "Get Allocation Recommendation"
- View the optimal distribution across channels
- Review AI-powered recommendations

### 4. Export Data

- Click "Export" in the navigation
- Download CSV file with all campaign data
- Use for external analysis or reporting

## Project Structure

```
budget-allocator/
├── app.js                 # Main application entry point
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── README.md             # This file
│
├── routes/
│   └── index.js          # All route handlers
│
├── models/
│   ├── database.js       # Database initialization
│   ├── Campaign.js       # Campaign model
│   └── Prediction.js     # Prediction model
│
├── services/
│   ├── mlModel.js        # TensorFlow.js ML model
│   ├── googleAdsService.js
│   ├── metaAdsService.js
│   ├── tiktokAdsService.js
│   └── exportService.js  # CSV export functionality
│
├── views/
│   ├── layouts/
│   │   └── main.ejs      # Main layout template
│   ├── partials/
│   │   └── header.ejs    # Header partial
│   ├── index.ejs         # Dashboard view
│   ├── import.ejs        # Import data view
│   └── predict.ejs       # Predictions view
│
├── public/
│   ├── css/
│   │   └── style.css     # Application styles
│   └── js/
│       └── app.js        # Frontend JavaScript
│
└── data/
    └── budget_allocator.db  # SQLite database (created on first run)
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Dashboard homepage |
| GET | `/import` | Import data page |
| GET | `/predict` | Predictions page |
| GET | `/export` | Export data as CSV |
| POST | `/import/:platform` | Import from platform (google/meta/tiktok/all) |
| POST | `/train` | Train ML model |
| GET | `/model-status` | Get model training status |
| POST | `/predict` | Get budget allocation prediction |
| GET | `/predictions` | Get historical predictions |
| GET | `/api/campaigns` | Get campaign data (API) |
| GET | `/api/stats` | Get aggregated statistics |
| DELETE | `/data/clear` | Clear all campaign data |

## Machine Learning Model

The application uses a neural network built with TensorFlow.js:

- **Input Features**: Spend, day of week, is weekend, clicks, CTR
- **Architecture**: 
  - Input layer (5 features)
  - Hidden layer 1 (32 neurons, ReLU)
  - Hidden layer 2 (16 neurons, ReLU)
  - Output layer (1 neuron - predicted revenue)
- **Training**: Adam optimizer, MSE loss function
- **Fallback**: Uses average ROAS when insufficient training data

## API Integration Notes

### Google Ads API
- Requires OAuth2 authentication
- Needs developer token and customer ID
- Fetches campaign metrics for last 30 days

### Meta Ads API
- Requires access token with ads_read permission
- Needs ad account ID
- Fetches Facebook & Instagram campaign data

### TikTok Ads API
- Requires access token
- Needs advertiser ID
- Fetches TikTok campaign performance data

**Note**: If API credentials are not configured, the app generates realistic sample data for demonstration.

## Customization

### Styling
Modify `public/css/style.css` to change colors, fonts, and layout.

### ML Model
Edit `services/mlModel.js` to adjust:
- Network architecture
- Training parameters (epochs, batch size)
- Feature engineering

### Database Schema
Update `models/database.js` to add/remove fields.

## Troubleshooting

### Model won't train
- Ensure you have at least 10 campaign records
- Check that data includes spend and revenue values

### API import fails
- Verify API credentials in `.env`
- Check network connectivity
- Review API rate limits

### Charts not displaying
- Ensure Chart.js CDN is accessible
- Check browser console for errors

## License

MIT License - feel free to use and modify for your projects.

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

---

**Built with ❤️ using Node.js, Express, TensorFlow.js, and Chart.js**
