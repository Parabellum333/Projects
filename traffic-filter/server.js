const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const db = require('./backend/database');
const TrafficFilter = require('./backend/trafficFilter');
const { v4: uuidv4 } = require('uuid');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Instance de filtrare
const trafficFilter = new TrafficFilter();

// ==================== RUTE ====================

// Dashboard principal
app.get('/', (req, res) => {
  try {
    // Obține statistici din baza de date
    const totalTraffic = db.prepare('SELECT COUNT(*) as count FROM traffic_data').get().count;
    const botTraffic = db.prepare('SELECT COUNT(*) as count FROM traffic_data WHERE is_bot = 1').get().count;
    const humanTraffic = totalTraffic - botTraffic;
    
    // Ultimele înregistrări
    const recentTraffic = db.prepare(`
      SELECT * FROM traffic_data 
      ORDER BY created_at DESC 
      LIMIT 20
    `).all();

    // Distribuție pe motive
    const botReasonsQuery = db.prepare(`
      SELECT bot_reason, COUNT(*) as count 
      FROM traffic_data 
      WHERE is_bot = 1 AND bot_reason IS NOT NULL
      GROUP BY bot_reason
    `).all();

    const botReasons = {};
    for (const row of botReasonsQuery) {
      botReasons[row.bot_reason] = row.count;
    }

    res.render('dashboard', {
      totalTraffic,
      botTraffic,
      humanTraffic,
      botPercentage: totalTraffic > 0 ? ((botTraffic / totalTraffic) * 100).toFixed(2) : 0,
      humanPercentage: totalTraffic > 0 ? ((humanTraffic / totalTraffic) * 100).toFixed(2) : 0,
      recentTraffic,
      botReasons,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Eroare la încărcarea dashboard-ului:', error);
    res.render('dashboard', {
      totalTraffic: 0,
      botTraffic: 0,
      humanTraffic: 0,
      botPercentage: 0,
      humanPercentage: 0,
      recentTraffic: [],
      botReasons: {},
      lastUpdated: new Date().toISOString(),
      error: 'Eroare la încărcarea datelor'
    });
  }
});

// API - Submit trafic pentru analiză
app.post('/api/analyze', (req, res) => {
  try {
    const { sessionId, userAgent, ipAddress, clickTimestamps, browserData } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID este necesar' });
    }

    // Pregătește datele pentru analiză
    const trafficData = {
      sessionId: sessionId || uuidv4(),
      userAgent: userAgent || '',
      ipAddress: ipAddress || '',
      clickTimestamps: clickTimestamps || [],
      browserData: browserData || {}
    };

    // Analizează traficul
    const analysisResult = trafficFilter.filterTrafficData(trafficData);

    // Salvează în baza de date
    const insertStmt = db.prepare(`
      INSERT INTO traffic_data 
      (session_id, user_agent, ip_address, timestamp, click_timestamps, time_between_clicks, is_bot, bot_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const timeBetweenClicks = [];
    if (clickTimestamps && clickTimestamps.length > 1) {
      for (let i = 1; i < clickTimestamps.length; i++) {
        timeBetweenClicks.push(clickTimestamps[i] - clickTimestamps[i - 1]);
      }
    }

    insertStmt.run(
      trafficData.sessionId,
      trafficData.userAgent,
      trafficData.ipAddress,
      Date.now(),
      JSON.stringify(clickTimestamps),
      JSON.stringify(timeBetweenClicks),
      analysisResult.isBot ? 1 : 0,
      analysisResult.reasons.join(', ') || null
    );

    res.json({
      success: true,
      isBot: analysisResult.isBot,
      humanSignal: analysisResult.humanSignal,
      reasons: analysisResult.reasons,
      confidence: analysisResult.confidence,
      sessionId: trafficData.sessionId
    });
  } catch (error) {
    console.error('Eroare la analiza traficului:', error);
    res.status(500).json({ error: 'Eroare internă la procesare', details: error.message });
  }
});

// API - Submit lot de date marketing
app.post('/api/batch-analyze', (req, res) => {
  try {
    const { data } = req.body;

    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: 'Datele trebuie să fie un array' });
    }

    const results = [];
    const insertStmt = db.prepare(`
      INSERT INTO traffic_data 
      (session_id, user_agent, ip_address, timestamp, click_timestamps, time_between_clicks, is_bot, bot_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of data) {
      const analysisResult = trafficFilter.filterTrafficData(item);
      
      const timeBetweenClicks = [];
      if (item.clickTimestamps && item.clickTimestamps.length > 1) {
        for (let i = 1; i < item.clickTimestamps.length; i++) {
          timeBetweenClicks.push(item.clickTimestamps[i] - item.clickTimestamps[i - 1]);
        }
      }

      const sessionId = item.sessionId || uuidv4();
      
      insertStmt.run(
        sessionId,
        item.userAgent || '',
        item.ipAddress || '',
        Date.now(),
        JSON.stringify(item.clickTimestamps || []),
        JSON.stringify(timeBetweenClicks),
        analysisResult.isBot ? 1 : 0,
        analysisResult.reasons.join(', ') || null
      );

      results.push({
        sessionId,
        isBot: analysisResult.isBot,
        humanSignal: analysisResult.humanSignal,
        reasons: analysisResult.reasons
      });
    }

    // Generează raport
    const report = trafficFilter.generateReport(data);

    res.json({
      success: true,
      results,
      report
    });
  } catch (error) {
    console.error('Eroare la analiza în lot:', error);
    res.status(500).json({ error: 'Eroare internă la procesare', details: error.message });
  }
});

// API - Obține doar semnale umane
app.get('/api/human-signals', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const humanSignals = db.prepare(`
      SELECT * FROM traffic_data 
      WHERE is_bot = 0 OR (is_bot IS NULL)
      ORDER BY created_at DESC 
      LIMIT ?
    `).all(limit);

    res.json({
      success: true,
      count: humanSignals.length,
      data: humanSignals
    });
  } catch (error) {
    console.error('Eroare la obținerea semnalelor umane:', error);
    res.status(500).json({ error: 'Eroare internă', details: error.message });
  }
});

// API - Obține raport detaliat
app.get('/api/report', (req, res) => {
  try {
    const allTraffic = db.prepare('SELECT * FROM traffic_data').all();
    
    // Convert string fields back to arrays
    const trafficData = allTraffic.map(row => ({
      ...row,
      clickTimestamps: row.click_timestamps ? JSON.parse(row.click_timestamps) : [],
      timeBetweenClicks: row.time_between_clicks ? JSON.parse(row.time_between_clicks) : []
    }));

    const report = trafficFilter.generateReport(trafficData);

    res.json({
      success: true,
      report
    });
  } catch (error) {
    console.error('Eroare la generarea raportului:', error);
    res.status(500).json({ error: 'Eroare internă', details: error.message });
  }
});

// API - Șterge toate datele
app.delete('/api/clear-data', (req, res) => {
  try {
    db.exec('DELETE FROM traffic_data');
    res.json({ success: true, message: 'Datele au fost șterse' });
  } catch (error) {
    console.error('Eroare la ștergerea datelor:', error);
    res.status(500).json({ error: 'Eroare internă', details: error.message });
  }
});

// Pagină de testare
app.get('/test', (req, res) => {
  res.render('test', { result: null });
});

// Simulare trafic pentru testare
app.post('/api/simulate', async (req, res) => {
  try {
    const { type, count = 10 } = req.body;
    const simulatedData = [];

    for (let i = 0; i < count; i++) {
      if (type === 'bot') {
        // Simulează trafic de bot
        const baseTime = Date.now();
        const clickTimestamps = [];
        for (let j = 0; j < 10; j++) {
          clickTimestamps.push(baseTime + (j * 50)); // Timing uniform - 50ms
        }
        
        simulatedData.push({
          sessionId: uuidv4(),
          userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
          ipAddress: '45.33.32.156',
          clickTimestamps,
          browserData: {
            webdriver: true,
            plugins: 0,
            languages: ['en-US'],
            screenWidth: 1920,
            screenHeight: 1080
          }
        });
      } else {
        // Simulează trafic uman
        const baseTime = Date.now();
        const clickTimestamps = [];
        let currentTime = baseTime;
        for (let j = 0; j < 10; j++) {
          currentTime += Math.floor(Math.random() * 500) + 200; // 200-700ms variație
          clickTimestamps.push(currentTime);
        }
        
        simulatedData.push({
          sessionId: uuidv4(),
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          ipAddress: '86.123.45.67',
          clickTimestamps,
          browserData: {
            webdriver: false,
            plugins: 5,
            languages: ['ro-RO', 'en-US'],
            screenWidth: 1920,
            screenHeight: 1080
          }
        });
      }
    }

    // Procesează datele simulate direct în loc să facem fetch
    const insertStmt = db.prepare(`
      INSERT INTO traffic_data 
      (session_id, user_agent, ip_address, timestamp, click_timestamps, time_between_clicks, is_bot, bot_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const results = [];
    for (const item of simulatedData) {
      const analysisResult = trafficFilter.filterTrafficData(item);
      
      const timeBetweenClicks = [];
      if (item.clickTimestamps && item.clickTimestamps.length > 1) {
        for (let i = 1; i < item.clickTimestamps.length; i++) {
          timeBetweenClicks.push(item.clickTimestamps[i] - item.clickTimestamps[i - 1]);
        }
      }

      insertStmt.run(
        item.sessionId,
        item.userAgent,
        item.ipAddress,
        Date.now(),
        JSON.stringify(item.clickTimestamps),
        JSON.stringify(timeBetweenClicks),
        analysisResult.isBot ? 1 : 0,
        analysisResult.reasons.join(', ') || null
      );

      results.push({
        sessionId: item.sessionId,
        isBot: analysisResult.isBot,
        humanSignal: analysisResult.humanSignal,
        reasons: analysisResult.reasons
      });
    }

    const report = trafficFilter.generateReport(simulatedData);

    res.json({
      success: true,
      message: `${count} sesiuni ${type === 'bot' ? 'de bot' : 'umane'} simulate`,
      result: { results, report }
    });
  } catch (error) {
    console.error('Eroare la simulare:', error);
    res.status(500).json({ error: 'Eroare la simulare', details: error.message });
  }
});

// Pornire server
app.listen(PORT, () => {
  console.log(`Serverul rulează pe http://localhost:${PORT}`);
  console.log(`Mediu: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
