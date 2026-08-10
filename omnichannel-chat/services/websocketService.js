const WebSocket = require('ws');

class WebSocketServer {
  constructor(server) {
    this.wss = new WebSocket.Server({ server });
    this.clients = new Set();
    this.setupWebSocket();
  }

  setupWebSocket() {
    this.wss.on('connection', (ws) => {
      console.log('New WebSocket client connected');
      this.clients.add(ws);

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          console.log('Received WebSocket message:', data);
          
          // Handle real-time messages if needed
          this.broadcast({
            type: 'message_received',
            data: data
          });
        } catch (error) {
          console.error('WebSocket message error:', error);
        }
      });

      ws.on('close', () => {
        console.log('WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'welcome',
        message: 'Conectat la serverul omnichannel'
      }));
    });
  }

  broadcast(data) {
    const message = JSON.stringify(data);
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  notifyCampaignUpdate(campaignData) {
    this.broadcast({
      type: 'campaign_update',
      data: campaignData,
      timestamp: new Date().toISOString()
    });
  }

  notifyCommandExecuted(commandData) {
    this.broadcast({
      type: 'command_executed',
      data: commandData,
      timestamp: new Date().toISOString()
    });
  }

  getConnectedClientsCount() {
    return this.clients.size;
  }
}

module.exports = WebSocketServer;
