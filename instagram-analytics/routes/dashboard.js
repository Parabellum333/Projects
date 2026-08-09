const express = require('express');
const router = express.Router();
const axios = require('axios');
const moment = require('moment');
const Account = require('../models/Account');
const Insight = require('../models/Insight');
const { ensureAuthenticated, loadAccount } = require('../middleware/auth');

const INSTAGRAM_BASE_URL = 'https://graph.facebook.com/v18.0';

// Aplică middleware pentru toate rutele din dashboard
router.use(ensureAuthenticated);
router.use(loadAccount);

// Pagina principală de dashboard
router.get('/', async (req, res) => {
  try {
    const accountId = req.session.accountId;
    
    // Obține date pentru ultimele 30 de zile
    const endDate = moment().format('YYYY-MM-DD');
    const startDate = moment().subtract(30, 'days').format('YYYY-MM-DD');
    const prevEndDate = moment().subtract(1, 'day').format('YYYY-MM-DD');
    const prevStartDate = moment().subtract(61, 'days').format('YYYY-MM-DD');

    // Obține insights recente
    const insights = await new Promise((resolve, reject) => {
      Insight.getByPeriod(accountId, startDate, endDate, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    // Obține aggregated metrics pentru perioada curentă
    const currentMetrics = await new Promise((resolve, reject) => {
      Insight.getAggregated(accountId, startDate, endDate, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    // Obține aggregated metrics pentru perioada anterioară
    const previousMetrics = await new Promise((resolve, reject) => {
      Insight.getAggregated(accountId, prevStartDate, prevEndDate, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    // Calculează procentele de creștere
    const growthRates = calculateGrowthRates(currentMetrics, previousMetrics);

    // Pregătește datele pentru grafice
    const chartData = prepareChartData(insights);

    // Obține recomandări
    const recommendations = generateRecommendations(currentMetrics, growthRates);

    res.render('dashboard', {
      title: 'Dashboard',
      account: req.account,
      metrics: {
        current: currentMetrics,
        previous: previousMetrics,
        growth: growthRates
      },
      charts: chartData,
      recommendations,
      period: {
        start: startDate,
        end: endDate
      }
    });

  } catch (error) {
    console.error('Eroare la încărcarea dashboard:', error);
    res.render('dashboard', {
      title: 'Dashboard',
      account: req.account,
      error: 'Eroare la încărcarea datelor',
      metrics: null,
      charts: null,
      recommendations: [],
      period: null
    });
  }
});

// API endpoint pentru insights
router.get('/api/insights', (req, res) => {
  const accountId = req.session.accountId;
  const days = parseInt(req.query.days) || 30;
  
  const endDate = moment().format('YYYY-MM-DD');
  const startDate = moment().subtract(days, 'days').format('YYYY-MM-DD');

  Insight.getByPeriod(accountId, startDate, endDate, (err, insights) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ insights });
  });
});

// API endpoint pentru sincronizare manuală
router.post('/sync', async (req, res) => {
  try {
    const accountId = req.session.accountId;
    const account = req.account;

    // Obține insights de la Instagram API
    const insights = await fetchInstagramInsights(account);
    
    // Salvează insights în baza de date
    for (const insight of insights) {
      await new Promise((resolve, reject) => {
        Insight.upsert(accountId, insight, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }

    // Actualizează numărul de followers
    const userData = await fetchInstagramProfile(account);
    await new Promise((resolve, reject) => {
      Account.updateFollowers(accountId, userData.followers_count, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ success: true, message: 'Date sincronizate cu succes' });
  } catch (error) {
    console.error('Eroare la sincronizare:', error);
    res.status(500).json({ error: error.message });
  }
});

// Funcție pentru calcularea ratelor de creștere
function calculateGrowthRates(current, previous) {
  const rates = {};
  
  if (!current || !previous) return rates;

  const metrics = ['total_reach', 'total_impressions', 'total_engagement', 'net_follower_change'];
  
  metrics.forEach(metric => {
    const currValue = current[metric] || 0;
    const prevValue = previous[metric] || 0;
    
    if (prevValue === 0) {
      rates[metric] = currValue > 0 ? 100 : 0;
    } else {
      rates[metric] = ((currValue - prevValue) / prevValue * 100).toFixed(2);
    }
  });

  return rates;
}

// Funcție pentru pregătirea datelor pentru grafice
function prepareChartData(insights) {
  return {
    labels: insights.map(i => moment(i.date).format('DD MMM')),
    reach: insights.map(i => i.reach),
    impressions: insights.map(i => i.impressions),
    engagement: insights.map(i => i.engagement),
    followers: insights.map(i => i.follower_change)
  };
}

// Funcție pentru generarea recomandărilor
function generateRecommendations(metrics, growth) {
  const recommendations = [];

  if (!metrics || !growth) return recommendations;

  // Verifică reach
  if (growth.total_reach < 0) {
    recommendations.push({
      type: 'warning',
      title: 'Reach în scădere',
      description: 'Reach-ul a scăzut față de perioada anterioară. Încearcă să postezi la ore diferite sau să folosești mai multe hashtag-uri relevante.'
    });
  } else if (growth.total_reach > 20) {
    recommendations.push({
      type: 'success',
      title: 'Reach excelent!',
      description: 'Felicitări! Reach-ul a crescut semnificativ. Continuă cu strategia actuală.'
    });
  }

  // Verifică engagement
  const engagementRate = metrics.current.total_engagement / metrics.current.total_reach * 100;
  if (engagementRate < 3) {
    recommendations.push({
      type: 'info',
      title: 'Îmbunătățește Engagement',
      description: 'Rata de engagement este sub medie. Încearcă să pui întrebări în caption, să folosești CTA sau să creezi conținut interactiv.'
    });
  } else if (engagementRate > 6) {
    recommendations.push({
      type: 'success',
      title: 'Engagement excelent!',
      description: 'Rata ta de engagement este peste medie. Conținutul tău rezonează bine cu audiența!'
    });
  }

  // Verifică impressions
  if (growth.total_impressions < 0) {
    recommendations.push({
      type: 'warning',
      title: 'Impressions în scădere',
      description: 'Numărul de impresii a scăzut. Consideră să postezi mai frecvent sau să folosești Instagram Stories.'
    });
  }

  // Verifică follower growth
  if (growth.net_follower_change < 0) {
    recommendations.push({
      type: 'info',
      title: 'Creștere followers',
      description: 'Ai pierdut followers în această perioadă. Analizează conținutul recent și asigură-te că oferi valoare audienței tale.'
    });
  }

  // Recomandare generală
  if (recommendations.length === 0) {
    recommendations.push({
      type: 'success',
      title: 'Performanță bună!',
      description: 'Toate metricile tale arată bine. Continuă să postezi conținut de calitate și să interacționezi cu audiența.'
    });
  }

  return recommendations;
}

// Funcție pentru obținerea insights de la Instagram API
async function fetchInstagramInsights(account) {
  const accessToken = account.access_token;
  const instagramUserId = account.instagram_user_id;
  const insights = [];

  // Obține ultimele 30 de zile
  const endDate = moment().format('YYYY-MM-DD');
  const startDate = moment().subtract(30, 'days').format('YYYY-MM-DD');

  try {
    const response = await axios.get(`${INSTAGRAM_BASE_URL}/${instagramUserId}/insights`, {
      params: {
        metric: 'reach,impressions,profile_views,follower_count',
        period: 'day',
        since: startDate,
        until: endDate,
        access_token: accessToken
      }
    });

    // Procesează răspunsul și creează insights zilnice
    const data = response.data.data;
    
    // Organizează datele pe zile
    const dailyMetrics = {};
    
    data.forEach(metric => {
      metric.values.forEach(value => {
        const date = value.end_time.split('T')[0];
        if (!dailyMetrics[date]) {
          dailyMetrics[date] = {
            date,
            reach: 0,
            impressions: 0,
            profile_views: 0,
            follower_change: 0
          };
        }
        
        if (metric.name === 'reach') {
          dailyMetrics[date].reach = value.value;
        } else if (metric.name === 'impressions') {
          dailyMetrics[date].impressions = value.value;
        } else if (metric.name === 'profile_views') {
          dailyMetrics[date].profile_views = value.value;
        } else if (metric.name === 'follower_count') {
          dailyMetrics[date].follower_change = value.value;
        }
      });
    });

    // Calculează engagement din postări
    const mediaResponse = await axios.get(`${INSTAGRAM_BASE_URL}/${instagramUserId}/media`, {
      params: {
        fields: 'like_count,comments_count,timestamp',
        limit: 100,
        access_token: accessToken
      }
    });

    // Adaugă likes și comments la fiecare zi
    mediaResponse.data.data.forEach(media => {
      const date = media.timestamp.split('T')[0];
      if (dailyMetrics[date]) {
        dailyMetrics[date].likes = (dailyMetrics[date].likes || 0) + (media.like_count || 0);
        dailyMetrics[date].comments = (dailyMetrics[date].comments || 0) + (media.comments_count || 0);
        dailyMetrics[date].engagement = (dailyMetrics[date].engagement || 0) + (media.like_count || 0) + (media.comments_count || 0);
      }
    });

    return Object.values(dailyMetrics);

  } catch (error) {
    console.error('Eroare la obținerea insights:', error.response?.data || error.message);
    throw error;
  }
}

// Funcție pentru obținerea profilului Instagram
async function fetchInstagramProfile(account) {
  const accessToken = account.access_token;
  const instagramUserId = account.instagram_user_id;

  const response = await axios.get(`${INSTAGRAM_BASE_URL}/${instagramUserId}`, {
    params: {
      fields: 'followers_count,follows_count,media_count',
      access_token: accessToken
    }
  });

  return response.data;
}

module.exports = router;
