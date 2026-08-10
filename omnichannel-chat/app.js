const express = require('express');
const http = require('http');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');
require('dotenv').config();

// Initialize database
require('./database/init');

const app = express();
const server = http.createServer(app);
const WebSocketServer = require('./services/websocketService');

// Routes
const indexRoutes = require('./routes/index');

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true in production with HTTPS
}));

// Initialize WebSocket
const wsServer = new WebSocketServer(server);

// Routes
app.use('/', indexRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    websocket_clients: wsServer.getConnectedClientsCount()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('chat', {
    title: 'Not Found',
    messages: [],
    error: 'Pagina nu a fost găsită'
  });
});

// Start server
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║                                                   ║
║   Omnichannel Campaign Chat Server                ║
║                                                   ║
║   Server running on port ${PORT}                     ║
║   URL: http://localhost:${PORT}                      ║
║                                                   ║
║   Endpoints:                                      ║
║   - Dashboard: http://localhost:${PORT}/             ║
║   - Chat: http://localhost:${PORT}/chat              ║
║   - Health: http://localhost:${PORT}/health          ║
║   - WebSocket: ws://localhost:${PORT}                ║
║                                                   ║
╚═══════════════════════════════════════════════════╝
  `);
});

module.exports = app;
