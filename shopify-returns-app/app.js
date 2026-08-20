const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const customerRoutes = require('./routes/customer');

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/customer', customerRoutes);

// Home route - installation/landing page
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Returns Manager - Shopify App</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0;
        }
        .container {
          background: white;
          padding: 40px;
          border-radius: 10px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.2);
          text-align: center;
          max-width: 500px;
        }
        h1 { color: #667eea; margin-bottom: 20px; }
        p { color: #666; margin-bottom: 30px; line-height: 1.6; }
        .btn {
          display: inline-block;
          background: #667eea;
          color: white;
          padding: 15px 30px;
          border-radius: 5px;
          text-decoration: none;
          font-weight: bold;
          transition: background 0.3s;
        }
        .btn:hover { background: #5a6fd6; }
        .features {
          text-align: left;
          margin: 30px 0;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 5px;
        }
        .features li {
          padding: 8px 0;
          list-style: none;
        }
        .features li:before {
          content: "✓";
          color: #28a745;
          margin-right: 10px;
          font-weight: bold;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>📦 Returns Manager</h1>
        <p>Automate your returns and refunds process with our powerful Shopify app.</p>
        
        <ul class="features">
          <li>Customer self-service return portal</li>
          <li>Automatic return label generation (PDF)</li>
          <li>Email notifications to suppliers</li>
          <li>Shopify refund integration</li>
          <li>Admin dashboard with statistics</li>
          <li>Configurable return rules</li>
        </ul>
        
        <form action="/auth" method="GET">
          <input type="text" 
                 name="shop" 
                 placeholder="your-store.myshopify.com" 
                 required
                 style="padding: 12px; width: 100%; margin-bottom: 15px; border: 1px solid #ddd; border-radius: 5px; font-size: 1rem;">
          <button type="submit" class="btn">Install App</button>
        </form>
        
        <p style="margin-top: 30px; font-size: 0.9rem;">
          <a href="/admin?shop=your-store.myshopify.com" style="color: #667eea;">Admin Login</a> | 
          <a href="/customer?shop=your-store.myshopify.com&customer_id=123" style="color: #667eea;">Customer Portal Demo</a>
        </p>
      </div>
    </body>
    </html>
  `);
});

// API endpoint for webhooks (future use)
app.post('/webhooks/*', (req, res) => {
  // Handle Shopify webhooks here
  res.status(200).send('OK');
});

// 404 handler
app.use((req, res) => {
  res.status(404).send('Page not found');
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something went wrong!');
});

app.listen(PORT, () => {
  console.log(`🚀 Returns Manager app running on http://localhost:${PORT}`);
  console.log(`📊 Admin Dashboard: http://localhost:${PORT}/admin`);
  console.log(`👤 Customer Portal: http://localhost:${PORT}/customer`);
});

module.exports = app;
