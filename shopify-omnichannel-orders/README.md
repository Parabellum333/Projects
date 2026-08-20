# Shopify Omnichannel Orders App

A comprehensive Shopify application for synchronizing orders from multiple e-commerce platforms (TikTok Shop, Amazon, eBay, Etsy) into a unified dashboard.

## 🚀 Features

### Core Functionality
- **Multi-Platform Integration**: Connect to TikTok Shop, Amazon, eBay, and Etsy APIs
- **Unified Dashboard**: View all orders from all platforms in one place
- **Bulk Order Processing**: Process multiple orders simultaneously
- **Automatic Status Updates**: Sync order status across all platforms
- **Unified Tracking**: Single tracking number visible to customers regardless of platform
- **Monthly Reports**: Generate detailed reports per platform

### Technical Features
- OAuth 2.0 authentication for all platforms
- SQLite database for local data storage
- Real-time order synchronization
- Automatic token refresh for API connections
- RESTful API architecture

## 📁 Project Structure

```
shopify-omnichannel-orders/
├── src/
│   ├── app.js                 # Main application entry point
│   ├── config/
│   │   └── index.js           # Configuration management
│   ├── models/
│   │   ├── database.js        # Database initialization
│   │   └── Order.js           # Order model
│   ├── routes/
│   │   ├── api.js             # API routes
│   │   └── auth.js            # OAuth routes
│   ├── services/
│   │   ├── tiktokService.js   # TikTok Shop API
│   │   ├── amazonService.js   # Amazon API
│   │   ├── eBayService.js     # eBay API
│   │   ├── etsyService.js     # Etsy API
│   │   ├── shopifyService.js  # Shopify API
│   │   └── syncService.js     # Sync orchestration
│   ├── views/
│   │   ├── pages/
│   │   │   ├── dashboard.ejs
│   │   │   ├── connections.ejs
│   │   │   ├── reports.ejs
│   │   │   └── error.ejs
│   │   └── partials/
│   │       ├── header.ejs
│   │       └── footer.ejs
│   └── public/
│       ├── css/
│       │   └── style.css
│       └── js/
│           └── app.js
├── data/                      # SQLite database storage
├── .env.example              # Environment variables template
├── package.json
└── README.md
```

## 🛠️ Installation

### Prerequisites
- Node.js v16 or higher
- npm or yarn
- Developer accounts for each platform you want to integrate

### Steps

1. **Clone the repository**
```bash
git clone <repository-url>
cd shopify-omnichannel-orders
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` with your API credentials:
```env
# Shopify
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_orders,write_orders,read_products,write_products
SHOP_URL=your-shop.myshopify.com

# TikTok Shop
TIKTOK_APP_KEY=your_tiktok_app_key
TIKTOK_APP_SECRET=your_tiktok_app_secret
TIKTOK_SELLER_ID=your_tiktok_seller_id

# Amazon
AMAZON_CLIENT_ID=your_amazon_client_id
AMAZON_CLIENT_SECRET=your_amazon_client_secret
AMAZON_SELLER_ID=your_amazon_seller_id
AMAZON_REGION=eu

# eBay
EBAY_CLIENT_ID=your_ebay_client_id
EBAY_CLIENT_SECRET=your_ebay_client_secret
EBAY_RU_NAME=your_ebay_ru_name
EBAY_ENVIRONMENT=sandbox

# Etsy
ETSY_KEYSTRING=your_etsy_keystring
ETSY_SHARED_SECRET=your_etsy_shared_secret

# App
APP_URL=http://localhost:3000
SESSION_SECRET=your_session_secret
PORT=3000
DATABASE_PATH=./data/orders.db
```

4. **Initialize the database**
```bash
npm run init-db
```

5. **Start the application**
```bash
# Development
npm run dev

# Production
npm start
```

The application will be available at `http://localhost:3000/admin`

## 🔌 Platform Setup

### Shopify
1. Create a custom app in your Shopify admin
2. Configure the required scopes
3. Add the API key and secret to `.env`

### TikTok Shop
1. Register as a TikTok Shop developer
2. Create an application in the developer portal
3. Configure redirect URI: `http://localhost:3000/auth/tiktok/callback`
4. Add credentials to `.env`

### Amazon SP-API
1. Register in Amazon Seller Central
2. Create an application in Seller Central
3. Configure redirect URI
4. Add LWA credentials to `.env`

### eBay
1. Register on eBay Developers Program
2. Create an application
3. Configure RuName for OAuth
4. Add credentials to `.env`

### Etsy
1. Register on Etsy Developer Portal
2. Create an application
3. Configure OAuth redirect
4. Add keystring and shared secret to `.env`

## 📊 Usage

### Connecting Platforms
1. Navigate to `/admin/connections`
2. Click "Connect" for each platform
3. Authorize the application on each platform
4. You'll be redirected back upon successful connection

### Syncing Orders
- **Manual Sync**: Click "Sync All Platforms" or individual platform sync buttons
- **Automatic Sync**: Configure cron jobs for periodic syncing (future feature)

### Processing Orders
1. Select orders using checkboxes
2. Click "Bulk Actions" → "Fulfill Selected"
3. Enter tracking information
4. Tracking will be updated across all platforms

### Generating Reports
1. Navigate to `/admin/reports/monthly`
2. Select year and month
3. View breakdown by platform
4. Export reports (CSV/PDF - future feature)

## 🔄 API Endpoints

### Dashboard
- `GET /admin` - Main dashboard
- `POST /admin/sync-all` - Sync all platforms
- `POST /admin/sync/:platform` - Sync specific platform

### Orders
- `GET /admin/order/:id` - Get order details
- `POST /admin/order/:id/tracking` - Update tracking info
- `POST /admin/bulk-process` - Bulk order processing

### Reports
- `GET /admin/reports/monthly?year=2024&month=1` - Monthly report

### Connections
- `GET /admin/connections` - View/manage connections
- `GET /auth/:platform` - Initiate OAuth
- `GET /auth/:platform/callback` - OAuth callback

## 🗄️ Database Schema

### Tables
- `platform_connections` - OAuth tokens and connection status
- `orders` - Unified order data
- `order_items` - Individual order line items
- `bulk_jobs` - Bulk processing job tracking
- `monthly_reports` - Cached monthly reports

## 🔒 Security

- OAuth 2.0 for all platform integrations
- Session-based authentication
- Environment variables for sensitive data
- HTTPS recommended for production

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test
```

## 📝 License

MIT License

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 🐛 Troubleshooting

### Common Issues

**Token Expiration**
- Tokens are automatically refreshed when expired
- If issues persist, reconnect the platform

**API Rate Limits**
- Implement exponential backoff for retries
- Consider caching frequently accessed data

**Database Lock**
- Ensure only one process accesses the database
- Use WAL mode for better concurrency

## 📞 Support

For issues and feature requests, please open an issue on GitHub.

---

Built with ❤️ using Node.js, Express, and SQLite
