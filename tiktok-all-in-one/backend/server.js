const app = require('./app');
const config = require('./config');
const db = require('./models/database');

const PORT = config.server.port;

// Start server
const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎵 TikTok All-in-One Platform                           ║
║                                                           ║
║   Server running on port ${PORT}                            ║
║   Environment: ${config.server.env.padEnd(36)} ║
║                                                           ║
║   Features:                                               ║
║   ✓ TikTok Shop Product Research                          ║
║   ✓ Auto Like & Comment Bot                               ║
║   ✓ Content Repurposer                                    ║
║   ✓ TikTok Live Interactive                               ║
║   ✓ Ad Spy                                                ║
║   ✓ Scheduler & Analytics                                 ║
║   ✓ Comment-to-DM Automation                              ║
║   ✓ Affiliate Video Generator                             ║
║   ✓ Trend Alerts                                          ║
║   ✓ Follower Analytics                                    ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Closing server...');
  server.close(() => {
    console.log('Server closed.');
    db.close();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Closing server...');
  server.close(() => {
    console.log('Server closed.');
    db.close();
    process.exit(0);
  });
});

module.exports = server;
