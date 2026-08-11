# AI Store Builder - Shopify Dropshipping Store Generator

🚀 **Build complete Shopify dropshipping stores in minutes using AI!**

This application uses OpenAI's GPT models to automatically generate:
- Store name, slogan, and description
- 30+ products with SEO-optimized descriptions
- Theme selection and application
- Collection categories
- Policy pages (shipping, refunds, privacy, terms)

## Features

✨ **AI-Powered Store Generation**
- Select from popular niches or specify your own
- Get a unique store name and branding
- Auto-generated product catalog (30-50 products)
- SEO-optimized product descriptions

🛍️ **Shopify Integration**
- OAuth 2.0 authentication
- Automatic product sync to Shopify
- Theme application
- Collection creation
- Policy page generation

📊 **Admin Dashboard**
- Real-time build progress tracking
- Product management (edit, delete)
- Store settings configuration
- Build logs and activity history

## Tech Stack

- **Backend:** Node.js + Express
- **Frontend:** EJS templates + CSS
- **Database:** SQLite (better-sqlite3)
- **AI:** OpenAI API (GPT-4, GPT-3.5-turbo)
- **E-commerce:** Shopify Admin API

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Shopify Partner Account** - Create an app at [partners.shopify.com](https://partners.shopify.com)
3. **OpenAI API Key** - Get one at [platform.openai.com](https://platform.openai.com)

## Installation

### 1. Clone the repository

```bash
cd shopify-ai-builder
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Shopify API Configuration
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_themes,write_themes,read_orders,write_orders,read_shipping,write_shipping,read_customers,write_customers
SHOPIFY_HOST_NAME=localhost:3000

# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key

# Session Secret (generate a random string)
SESSION_SECRET=your_random_session_secret

# Database path
DATABASE_PATH=./data/store_builder.db

# App URL
APP_URL=http://localhost:3000
```

### 4. Set up Shopify App

1. Go to [Shopify Partners](https://partners.shopify.com)
2. Create a new app
3. Configure OAuth redirect URL: `http://localhost:3000/auth/callback`
4. Add the required scopes (see `.env` file)
5. Copy API Key and Secret to your `.env` file

### 5. Start the application

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

Visit `http://localhost:3000` in your browser.

## Usage

### Building a Store

1. **Enter your Shopify store domain** (e.g., `mystore.myshopify.com`)
2. **Select a niche** from the available options
3. **Click "Generate Store with AI"**
4. **Wait for the build process** (typically 2-5 minutes)
   - Store identity generation
   - Product generation (30+ items)
   - Theme application
   - Product sync to Shopify
   - Collection creation
   - Policy pages

### Managing Your Store

After building:
- **Products**: View, edit, or delete generated products
- **Settings**: Update store information, view build logs
- **Visit Store**: Access your live Shopify store

## Project Structure

```
shopify-ai-builder/
├── app.js                 # Main application entry
├── config/
│   └── config.js         # Configuration settings
├── middleware/
│   └── auth.js           # Authentication middleware
├── models/
│   ├── database.js       # Database initialization
│   ├── Store.js          # Store model
│   ├── Product.js        # Product model
│   └── BuildLog.js       # Build log model
├── routes/
│   ├── index.js          # Home page routes
│   ├── auth.js           # OAuth authentication
│   └── dashboard.js      # Dashboard routes
├── services/
│   ├── AIService.js      # OpenAI integration
│   ├── ShopifyService.js # Shopify API integration
│   └── StoreBuilderService.js  # Build orchestration
├── views/
│   ├── index.ejs         # Landing page
│   ├── layout.ejs        # Base layout
│   ├── error.ejs         # Error page
│   ├── auth/
│   │   └── login.ejs     # Login page
│   ├── dashboard/
│   │   ├── layout.ejs    # Dashboard layout
│   │   ├── index.ejs     # Dashboard home
│   │   ├── products.ejs  # Products list
│   │   ├── product-edit.ejs  # Edit product
│   │   └── settings.ejs  # Settings page
│   └── partials/
│       ├── header.ejs
│       └── scripts.ejs
├── public/
│   ├── css/
│   │   └── style.css     # Stylesheet
│   └── js/
│       └── main.js       # Frontend JavaScript
├── data/                  # SQLite database (auto-created)
├── .env.example          # Environment template
├── package.json
└── README.md
```

## API Endpoints

### Public Routes
- `GET /` - Landing page
- `POST /initialize` - Initialize store build

### Authentication
- `GET /auth/login?shop=xxx` - Start OAuth flow
- `GET /auth/callback` - OAuth callback
- `GET /auth/logout` - Logout

### Dashboard (Protected)
- `GET /dashboard` - Dashboard home
- `POST /dashboard/build/start` - Start AI build
- `GET /dashboard/build/status` - Get build status
- `GET /dashboard/products` - Products list
- `GET /dashboard/products/:id/edit` - Edit product
- `POST /dashboard/products/:id` - Update product
- `DELETE /dashboard/products/:id` - Delete product
- `GET /dashboard/settings` - Settings page
- `POST /dashboard/settings` - Update settings

## AI Generation Details

### Store Information
- **Model:** GPT-4 Turbo
- **Output:** Store name, slogan, description, target audience, brand voice

### Products
- **Model:** GPT-4 Turbo
- **Quantity:** 30-50 products per niche
- **Fields:** Title, description, vendor, type, tags, pricing, SEO metadata

### Collections & Policies
- **Model:** GPT-3.5 Turbo
- **Collections:** 5-8 category collections
- **Policies:** Shipping, refund, privacy, terms of service

## Customization

### Adding New Niches
Edit the `popularNiches` array in `routes/index.js`:

```javascript
const popularNiches = [
  { id: 'your-niche', name: 'Your Niche Name', icon: '🎯' },
  // ...
];
```

### Modifying AI Prompts
Edit prompts in `services/AIService.js` to customize:
- Store identity generation
- Product generation parameters
- SEO optimization rules

### Styling
Modify `public/css/style.css` to change:
- Color scheme (CSS variables)
- Layout and spacing
- Component styles

## Troubleshooting

### Common Issues

**"HMAC verification failed"**
- Check that your `SHOPIFY_API_SECRET` is correct

**"Failed to generate products"**
- Verify your `OPENAI_API_KEY` is valid
- Check OpenAI API quota

**Database errors**
- Ensure the `data/` directory exists and is writable
- Try deleting `data/store_builder.db` to reset

**Shopify API rate limits**
- The app includes built-in rate limiting
- For large stores, builds may take longer

## Security Notes

⚠️ **Important:**
- Never commit `.env` files to version control
- Use strong, random session secrets in production
- Enable HTTPS in production
- Regularly rotate API keys
- Implement proper access controls for production use

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review the code comments
3. Consult Shopify and OpenAI documentation

---

Built with ❤️ using Node.js, Shopify API, and OpenAI
