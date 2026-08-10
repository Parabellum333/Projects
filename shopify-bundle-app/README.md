# Shopify Bundle App

A powerful Shopify application for creating and managing product bundles, similar to Bold Bundles. Increase your average order value with BOGO offers, Build-a-Box custom bundles, and "Sold Together" recommendations.

## Features

### Bundle Types
- **🎁 BOGO (Buy X Get Y Free)**: Create "Buy 2 Get 1 Free" and similar promotional offers
- **🏗️ Build-a-Box**: Let customers create their own custom product boxes
- **🤝 Sold Together**: Display complementary product recommendations on product pages

### Admin Dashboard
- Create and manage bundles with an intuitive interface
- Set discount types (percentage, fixed amount, free item)
- Configure minimum/maximum quantities
- Select products for each bundle
- Toggle bundle active/inactive status

### Frontend Widget
- Automatically injects on product pages via ScriptTag API
- Displays relevant bundle offers based on current product
- One-click "Add Bundle to Cart" functionality
- Responsive design that matches any Shopify theme

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: EJS templates + CSS
- **Database**: SQLite (better-sqlite3)
- **Shopify Integration**: @shopify/shopify-api
- **Authentication**: Shopify OAuth 2.0

## Project Structure

```
shopify-bundle-app/
├── app.js                 # Main application entry point
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── config/
│   └── shopify.js        # Shopify API configuration
├── controllers/          # Route controllers (if needed)
├── database/
│   └── init.js          # Database initialization
├── middleware/
│   └── auth.js          # Authentication middleware
├── models/
│   ├── Shop.js          # Shop model
│   ├── Bundle.js        # Bundle model
│   └── ScriptTag.js     # ScriptTag model
├── routes/
│   ├── auth.js          # OAuth authentication routes
│   ├── admin.js         # Admin dashboard routes
│   └── api.js           # REST API endpoints
├── services/
│   └── shopifyService.js # Shopify API service layer
├── views/
│   ├── layout.ejs       # Base layout template
│   ├── home.ejs         # Landing/installation page
│   ├── error.ejs        # Error page template
│   └── admin/
│       ├── dashboard.ejs # Admin dashboard
│       └── bundles/
│           ├── index.ejs # Bundles list
│           └── form.ejs  # Create/Edit bundle form
└── public/
    ├── css/
    │   └── admin.css    # Admin styles
    └── js/
        ├── admin.js     # Admin JavaScript
        └── widget.js    # Frontend bundle widget
```

## Installation

### Prerequisites
- Node.js 16+ installed
- npm or yarn package manager
- A Shopify store (development or partner store)
- Shopify Partner account to create app credentials

### 1. Clone and Install Dependencies

```bash
cd shopify-bundle-app
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your Shopify app credentials:

```env
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_script_tags
APP_URL=http://localhost:3000
PORT=3000
SESSION_SECRET=your_random_secret_key
DATABASE_PATH=./database/bundles.db
```

### 3. Create Shopify App

1. Go to your [Shopify Partners Dashboard](https://partners.shopify.com/)
2. Create a new app
3. Configure the following:
   - **App URL**: `http://localhost:3000` (for development)
   - **Allowed redirection URLs**: `http://localhost:3000/auth/callback`
   - **OAuth scopes**: 
     - `read_products`
     - `write_products`
     - `read_orders`
     - `write_script_tags`

4. Copy your API Key and API Secret into your `.env` file

### 4. Run the Application

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The app will be available at `http://localhost:3000`

### 5. Install on Your Store

1. Navigate to `http://localhost:3000`
2. Enter your store domain (e.g., `your-store.myshopify.com`)
3. Click "Install App"
4. Approve the permissions in Shopify
5. You'll be redirected to the admin dashboard

## Usage

### Creating Bundles

1. Go to **Admin Dashboard** → **Create Bundle**
2. Choose bundle type:
   - **BOGO**: For buy-X-get-Y-free promotions
   - **Build-a-Box**: For customizable product boxes
   - **Sold Together**: For product recommendations
3. Fill in bundle details:
   - Name (internal use)
   - Title (displayed to customers)
   - Description (optional)
4. Configure discount settings:
   - Discount type (percentage, fixed amount, free item)
   - Discount value
   - Minimum quantity required
5. Select products to include in the bundle
6. Save and activate the bundle

### Widget Display

The bundle widget automatically appears on product pages where:
- The product is part of an active bundle
- The bundle is configured for that product type

### Customizing the Widget

Edit `public/js/widget.js` to customize:
- Widget appearance and styling
- Button text and behavior
- Cart integration logic

## API Endpoints

### Public API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bundles/:productId` | Get bundles for a product |
| POST | `/api/cart/calculate` | Calculate bundle discounts |

### Admin API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/dashboard` | Admin dashboard |
| GET | `/admin/bundles` | List all bundles |
| GET | `/admin/bundles/new` | New bundle form |
| POST | `/admin/bundles` | Create bundle |
| GET | `/admin/bundles/:id/edit` | Edit bundle form |
| PUT | `/admin/bundles/:id` | Update bundle |
| DELETE | `/admin/bundles/:id` | Delete bundle |

## Database Schema

### Tables

**shops**
- id (PRIMARY KEY)
- shop_domain (UNIQUE)
- access_token
- scope
- created_at
- updated_at

**bundles**
- id (PRIMARY KEY)
- shop_id (FOREIGN KEY)
- name
- type (bogo, build-a-box, sold-together)
- title
- description
- discount_type
- discount_value
- min_quantity
- max_quantity
- is_active
- created_at
- updated_at

**bundle_items**
- id (PRIMARY KEY)
- bundle_id (FOREIGN KEY)
- product_id
- variant_id
- quantity
- is_required
- position

**script_tags**
- id (PRIMARY KEY)
- shop_id (FOREIGN KEY)
- script_tag_id
- src
- event

## Troubleshooting

### Common Issues

**OAuth Error: Invalid HMAC**
- Ensure your API secret is correct in `.env`
- Check that your APP_URL matches what's in Shopify Partners

**Script Tag Not Loading**
- Verify the APP_URL is publicly accessible (use ngrok for local testing)
- Check browser console for CORS errors
- Ensure ScriptTag scope is granted

**Database Errors**
- Make sure the `database/` directory exists and is writable
- Delete `bundles.db` and restart to recreate

### Development with ngrok

For testing on a real Shopify store during development:

```bash
# Install ngrok globally
npm install -g ngrok

# Start ngrok tunnel
ngrok http 3000

# Update your .env with the ngrok URL
APP_URL=https://your-subdomain.ngrok.io
```

Update your Shopify Partners app settings with the ngrok URL.

## Security Considerations

- Always use HTTPS in production
- Keep your SESSION_SECRET secure and unique
- Validate all user inputs
- Implement rate limiting for API endpoints
- Regularly update dependencies

## License

MIT License - feel free to use this for learning or commercial purposes.

## Support

For issues or questions, please open an issue on GitHub.

---

**Note**: This is a demonstration/boilerplate application. For production use, ensure proper security measures, error handling, and compliance with Shopify's App Store requirements.
