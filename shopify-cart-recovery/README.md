# Shopify Cart Recovery App

A complete Shopify application for recovering abandoned carts with automated email and SMS campaigns, similar to Omnisend/Klaviyo.

## 🚀 Features

- **Abandoned Cart Monitoring**: Automatically tracks cart updates via Shopify webhooks
- **Automated Email Campaigns**: 3-email recovery sequence (1h, 24h, 72h)
- **SMS Recovery**: Optional SMS reminders via Twilio integration
- **Personalization**: Dynamic content with customer name, cart items, and direct recovery links
- **Admin Dashboard**: Complete management interface for:
  - Email template configuration
  - SMS template configuration
  - Cart monitoring and manual recovery
  - Statistics and analytics
- **Multi-store Support**: Connect multiple Shopify stores

## 📁 Project Structure

```
shopify-cart-recovery/
├── app.js                      # Main application entry point
├── package.json                # Dependencies
├── .env.example               # Environment variables template
├── models/
│   ├── database.js            # SQLite database initialization
│   ├── shop.js                # Shop model
│   ├── cart.js                # Cart model
│   ├── email_template.js      # Email template model
│   └── sms_template.js        # SMS template model
├── routes/
│   ├── index.js               # Main routes (auth, admin, templates)
│   └── webhooks.js            # Shopify webhook handlers
├── middleware/
│   └── shopify_auth.js        # Shopify OAuth authentication
├── services/
│   ├── email_service.js       # Nodemailer email service
│   ├── sms_service.js         # Twilio SMS service
│   └── recovery_scheduler.js  # Automated recovery scheduler (node-cron)
├── views/
│   ├── layouts/
│   │   └── main.ejs           # Main layout template
│   ├── auth/
│   │   └── start.ejs          # Installation page
│   └── admin/
│       ├── dashboard.ejs      # Admin dashboard
│       ├── carts.ejs          # Cart management
│       ├── email_templates.ejs    # Email templates list
│       ├── email_template_form.ejs  # Email template form
│       ├── sms_templates.ejs      # SMS templates list
│       └── settings.ejs       # App settings
├── public/
│   ├── css/
│   │   └── style.css          # Application styles
│   └── js/
│       └── app.js             # Frontend JavaScript
└── README.md                  # This file
```

## 🛠️ Installation

### Prerequisites

- Node.js v14+ installed
- Shopify Partner account
- SMTP credentials (Gmail, SendGrid, etc.)
- Twilio account (for SMS features)

### Step 1: Clone and Install

```bash
cd shopify-cart-recovery
npm install
```

### Step 2: Configure Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Shopify API Configuration
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
SHOPIFY_SCOPES=read_orders,write_orders,read_customers,write_customers,read_checkouts,write_checkouts
SHOPIFY_HOST_NAME=localhost:3000

# Database
DATABASE_PATH=./data/shopify_cart_recovery.db

# Email Configuration (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=your_email@gmail.com

# Twilio SMS Configuration
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# App Session Secret
APP_SECRET=your_random_secret_key_here

# Environment
NODE_ENV=development
```

### Step 3: Create Shopify App

1. Go to [Shopify Partners](https://partners.shopify.com/)
2. Create a new app
3. Configure OAuth redirect URL: `http://localhost:3000/auth/callback`
4. Add required scopes:
   - `read_orders`, `write_orders`
   - `read_customers`, `write_customers`
   - `read_checkouts`, `write_checkouts`
5. Get your API key and secret

### Step 4: Run the Application

```bash
npm start
```

The app will be available at: `http://localhost:3000`

## 🔧 Configuration

### Setting Up Webhooks in Shopify

After installing the app on your store, configure these webhooks:

1. **Cart Update Webhook**
   - Event: `cart/update`
   - Format: JSON
   - URL: `https://your-domain.com/webhooks/cart/update`

2. **Order Created Webhook**
   - Event: `orders/create`
   - Format: JSON
   - URL: `https://your-domain.com/webhooks/orders/create`

Go to: **Shopify Admin → Settings → Notifications → Webhooks**

### Email Templates

The app comes with 3 default email templates:

1. **First Reminder** (1 hour after abandonment)
2. **Second Reminder** (24 hours after abandonment)
3. **Final Reminder** (72 hours after abandonment)

You can customize these in the admin dashboard under "Email Templates".

#### Available Placeholders

| Placeholder | Description | Example |
|------------|-------------|---------|
| `{{customer_name}}` | Customer's first name | John |
| `{{cart_items}}` | List of items in cart | - T-Shirt x2 - $25.00 |
| `{{total_price}}` | Total cart value | 100.00 |
| `{{currency}}` | Currency code | USD |
| `{{recovery_url}}` | Direct link to restore cart | https://store.myshopify.com/cart/... |
| `{{shop_domain}}` | Your store domain | mystore.myshopify.com |

### SMS Templates

Default SMS templates are created on installation. SMS is optional and requires Twilio configuration.

## 📊 Dashboard Features

### Overview Statistics
- Total abandoned carts
- Recovered carts count
- Revenue recovered
- Potential revenue
- Recovery rate percentage

### Cart Management
- View all abandoned carts
- Filter by status (abandoned/recovered)
- Manual recovery marking
- View cart details

### Template Management
- Create/edit email templates
- Configure send delays
- Enable/disable templates
- SMS template configuration

## 🔐 Security

- Shopify OAuth 2.0 authentication
- HMAC signature verification for webhooks
- Secure session management
- Environment variable protection

## 📈 How It Works

1. **Customer adds items to cart** → Shopify sends `cart/update` webhook
2. **App stores cart data** → Checks for customer email
3. **Scheduler runs hourly** → Finds carts matching delay times
4. **Sends personalized emails/SMS** → Using configured templates
5. **Customer clicks recovery link** → Returns to cart
6. **Order created** → `orders/create` webhook marks cart as recovered

## 🧪 Testing

### Test with a Real Shopify Store

1. Install the app on a development store
2. Add products to cart
3. Enter email at checkout
4. Abandon the cart
5. Check admin dashboard for cart appearance
6. Wait for scheduled emails (or adjust delays for testing)

### Test Email Sending

```javascript
// In Node.js console
const emailService = require('./services/email_service');
emailService.sendEmail(
  'test@example.com',
  'Test Subject',
  '<h1>Test Email</h1>',
  'Test Email'
);
```

## 🐛 Troubleshooting

### Emails Not Sending
- Check SMTP credentials in `.env`
- Verify email provider allows app passwords
- Check firewall/network settings

### Webhooks Not Received
- Ensure HTTPS is configured for production
- Verify webhook URLs in Shopify admin
- Check server logs for errors

### Database Errors
- Ensure `data/` directory exists and is writable
- Check SQLite permissions

## 📝 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Auth start page |
| `/auth/install` | GET | Begin Shopify OAuth |
| `/auth/callback` | GET | OAuth callback handler |
| `/admin/dashboard` | GET | Admin dashboard |
| `/admin/carts` | GET | View carts |
| `/admin/carts/:id/recover` | POST | Mark cart as recovered |
| `/admin/email-templates` | GET/POST | Manage email templates |
| `/admin/sms-templates` | GET/POST | Manage SMS templates |
| `/webhooks/cart/update` | POST | Cart update webhook |
| `/webhooks/orders/create` | POST | Order created webhook |
| `/health` | GET | Health check |

## 🛣️ Roadmap

- [ ] A/B testing for email templates
- [ ] Discount code generation
- [ ] Advanced analytics and reporting
- [ ] Multi-language support
- [ ] WhatsApp integration
- [ ] Push notification support
- [ ] Custom trigger events

## 📄 License

MIT License - feel free to use this for your projects!

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Support

For issues and questions, please open an issue on GitHub.

---

**Built with ❤️ using Node.js, Express, and Shopify API**
