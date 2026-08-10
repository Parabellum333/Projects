# 🎁 Shopify Loyalty App

A complete loyalty program application for Shopify stores, similar to Smile.io. Built with Node.js, Express, EJS, and SQLite.

## Features

### For Store Owners (Admin Dashboard)
- **Dashboard**: View key metrics including total customers, outstanding points, lifetime points, and redeemed points
- **Loyalty Settings**: Configure points earning rules:
  - Points per dollar spent
  - Review bonus points
  - Referral bonus points
  - Birthday bonus points
  - Social media follow points
- **Widget Customization**: Customize the customer-facing widget:
  - Primary and secondary colors
  - Widget position (bottom-left or bottom-right)
  - Page visibility settings
  - Custom messaging
- **Customer Management**: 
  - View all customers with their points balance
  - Search customers by email or name
  - View customer details and points history
  - Manually adjust points
- **Rewards Management**:
  - Create discount rewards
  - Create free product rewards
  - Set point requirements
  - Manage usage limits
  - Activate/deactivate rewards

### For Customers (Customer Portal)
- **Points Balance**: View current and lifetime points
- **Tier Status**: Bronze, Silver, Gold, Platinum tiers based on lifetime points
- **Points History**: See all transactions (earned and redeemed)
- **Redeem Rewards**: Browse and redeem available rewards
- **Referral Program**: Share referral links with friends
- **Birthday Setup**: Add birthday for bonus points

### Widget
- Beautiful floating widget that displays on store pages
- Shows points balance when customer is logged in
- Quick access to rewards
- Fully customizable appearance

## Technical Stack

- **Backend**: Node.js + Express
- **Frontend**: EJS templates + CSS
- **Database**: SQLite (better-sqlite3)
- **Shopify Integration**: @shopify/shopify-api
- **Authentication**: Shopify OAuth 2.0

## Installation

### Prerequisites
- Node.js 16+ installed
- npm or yarn package manager
- A Shopify store (for testing)
- Shopify Partner account (for app credentials)

### Setup Steps

1. **Clone or navigate to the app directory**
   ```bash
   cd shopify-loyalty-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your Shopify app credentials:
   ```
   SHOPIFY_API_KEY=your_api_key
   SHOPIFY_API_SECRET=your_api_secret
   SHOPIFY_SCOPES=read_customers,write_customers,read_orders,write_orders,read_products,write_products,write_script_tags
   SHOPIFY_HOST_NAME=localhost:3000
   APP_URL=http://localhost:3000
   SESSION_SECRET=your_random_secret
   PORT=3000
   DATABASE_PATH=./database/loyalty.db
   ```

4. **Initialize the database**
   ```bash
   npm run init-db
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Access the app**
   - Open http://localhost:3000 in your browser
   - Enter your Shopify store domain to install

## Creating a Shopify App

1. Go to [Shopify Partners](https://partners.shopify.com/)
2. Create a new app
3. Configure OAuth redirect URL: `http://localhost:3000/auth/callback`
4. Add required scopes:
   - `read_customers`, `write_customers`
   - `read_orders`, `write_orders`
   - `read_products`, `write_products`
   - `write_script_tags`
5. Copy API key and secret to your `.env` file

## Project Structure

```
shopify-loyalty-app/
├── app.js                 # Main application entry point
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── README.md             # This file
├── database/
│   └── init.js           # Database initialization
├── services/
│   ├── shopService.js    # Shop management
│   ├── customerService.js # Customer operations
│   ├── loyaltyService.js # Points logic
│   ├── rewardService.js  # Rewards management
│   ├── widgetService.js  # Widget generation
│   └── shopifyAPIService.js # Shopify API wrapper
├── routes/
│   ├── auth.js           # OAuth authentication
│   ├── admin.js          # Admin dashboard routes
│   ├── customer.js       # Customer portal routes
│   ├── api.js            # REST API endpoints
│   └── webhooks.js       # Shopify webhooks
├── views/
│   ├── layouts/
│   │   └── main.ejs
│   ├── admin/
│   │   ├── dashboard.ejs
│   │   ├── settings.ejs
│   │   ├── widget.ejs
│   │   ├── customers.ejs
│   │   └── rewards.ejs
│   ├── customer/
│   │   ├── login.ejs
│   │   ├── portal.ejs
│   │   └── referrals.ejs
│   └── index.ejs
└── public/
    ├── css/
    │   └── style.css
    └── js/
        └── widget.js
```

## Database Schema

### Tables
- **shops**: Store information and access tokens
- **loyalty_settings**: Points configuration per shop
- **customers**: Customer data and points balance
- **points_transactions**: All points earned/redeemed
- **rewards**: Available rewards
- **customer_rewards**: Redeemed rewards with codes
- **referrals**: Referral tracking
- **widget_settings**: Widget customization

## API Endpoints

### Public API
- `GET /api/widget/customer?shop=domain` - Get customer data for widget
- `POST /api/widget/redeem` - Redeem a reward
- `GET /api/customers/:id/balance` - Get customer points balance
- `POST /api/customers/:id/points` - Adjust points (admin only)

### Webhooks
- `POST /webhooks/orders/create` - Award points for purchases
- `POST /webhooks/customers/create` - Register new customers
- `POST /webhooks/app/uninstall` - Handle app uninstall

## Points System

### Earning Points
| Action | Default Points |
|--------|---------------|
| Purchase ($1) | 1 point |
| Product Review | 50 points |
| Successful Referral | 100 points |
| Birthday | 200 points |
| Social Media Follow | 30 points |
| Account Signup | 50 points |

### Customer Tiers
| Tier | Lifetime Points Required |
|------|-------------------------|
| Bronze | 0+ |
| Silver | 1,000+ |
| Gold | 5,000+ |
| Platinum | 10,000+ |

## Customization

### Widget Colors
Modify in admin dashboard or directly in `widgetService.js`:
- Primary color (default: #3b82f6)
- Secondary color (default: #1e40af)

### Points Values
Adjust in admin settings or default values in database:
- Points per dollar
- Bonus amounts for each action type

## Security Considerations

- All webhook requests are verified with HMAC
- Session-based authentication for admin and customer portals
- SQL injection prevention with parameterized queries
- CSRF protection recommended for production

## Production Deployment

1. Set `NODE_ENV=production`
2. Use a secure session secret
3. Enable HTTPS
4. Set up proper webhook URLs
5. Consider using PostgreSQL for larger deployments
6. Implement rate limiting
7. Add proper error logging

## Troubleshooting

### Common Issues

**OAuth fails**: Check that your redirect URL matches exactly in Shopify Partners dashboard

**Webhooks not working**: Ensure your app URL is publicly accessible (use ngrok for local testing)

**Database errors**: Run `npm run init-db` to ensure tables are created

**Widget not showing**: Verify script tag was installed during app installation

## License

MIT License - feel free to use and modify for your projects.

## Support

For issues or questions, please open an issue on GitHub.
