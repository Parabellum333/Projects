const express = require('express');
const router = express.Router();
const moment = require('moment');
const Account = require('../models/Account');
const Insight = require('../models/Insight');
const { ensureAuthenticated, loadAccount } = require('../middleware/auth');

// Aplică middleware
router.use(ensureAuthenticated);
router.use(loadAccount);

// Export CSV insights
router.get('/insights.csv', (req, res) => {
  const accountId = req.session.accountId;
  const days = parseInt(req.query.days) || 30;
  
  const endDate = moment().format('YYYY-MM-DD');
  const startDate = moment().subtract(days, 'days').format('YYYY-MM-DD');

  Insight.getByPeriod(accountId, startDate, endDate, (err, insights) => {
    if (err) {
      return res.status(500).send('Eroare la obținerea datelor');
    }

    // Creează conținutul CSV
    let csv = 'Data,Reach,Impressions,Engagement,Likes,Comments,Saves,Shares,Profile Views,Follower Change\n';
    
    insights.forEach(insight => {
      csv += `${insight.date},${insight.reach},${insight.impressions},${insight.engagement},${insight.likes},${insight.comments},${insight.saves},${insight.shares},${insight.profile_views},${insight.follower_change}\n`;
    });

    // Setează headers pentru download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=instagram_insights_${startDate}_to_${endDate}.csv`);
    res.send(csv);
  });
});

// Export CSV postări
router.get('/posts.csv', (req, res) => {
  const accountId = req.session.accountId;
  
  // Obține postările din baza de date
  const db = require('../config/database');
  
  db.all(`
    SELECT * FROM media_posts 
    WHERE account_id = ? 
    ORDER BY timestamp DESC 
    LIMIT 100
  `, [accountId], (err, posts) => {
    if (err) {
      return res.status(500).send('Eroare la obținerea datelor');
    }

    // Creează conținutul CSV
    let csv = 'ID,Tip,URL,Permalink,Caption,Data,Likes,Comments,Engagement Rate,Reach,Impressions,Saved\n';
    
    posts.forEach(post => {
      const caption = (post.caption || '').replace(/"/g, '""');
      csv += `"${post.instagram_media_id}","${post.media_type}","${post.media_url || ''}","${post.permalink || ''}","${caption}",${post.timestamp},${post.likes_count},${post.comments_count},${post.engagement_rate},${post.reach},${post.impressions},${post.saved}\n`;
    });

    // Setează headers pentru download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=instagram_posts_${moment().format('YYYYMMDD')}.csv`);
    res.send(csv);
  });
});

// Export complet (toate datele)
router.get('/full-export.csv', (req, res) => {
  const accountId = req.session.accountId;
  
  Promise.all([
    new Promise((resolve, reject) => {
      Account.getById(accountId, (err, account) => {
        if (err) reject(err);
        else resolve(account);
      });
    }),
    new Promise((resolve, reject) => {
      Insight.getRecent(accountId, 90, (err, insights) => {
        if (err) reject(err);
        else resolve(insights);
      });
    })
  ]).then(([account, insights]) => {
    // Creează un CSV cu summary
    let csv = '=== INSTAGRAM ANALYTICS EXPORT ===\n\n';
    csv += `Cont: @${account.username}\n`;
    csv += `Followers: ${account.followers_count}\n`;
    csv += `Following: ${account.following_count}\n`;
    csv += `Postări: ${account.media_count}\n`;
    csv += `Exportat la: ${moment().format('DD MMM YYYY, HH:mm')}\n\n`;
    
    csv += '=== INSIGHTS (Ultimele 90 zile) ===\n';
    csv += 'Data,Reach,Impressions,Engagement,Likes,Comments,Profile Views,Follower Change\n';
    
    insights.forEach(insight => {
      csv += `${insight.date},${insight.reach},${insight.impressions},${insight.engagement},${insight.likes},${insight.comments},${insight.profile_views},${insight.follower_change}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=instagram_full_export_${moment().format('YYYYMMDD')}.csv`);
    res.send(csv);
  }).catch(err => {
    console.error('Eroare la export:', err);
    res.status(500).send('Eroare la exportul datelor');
  });
});

module.exports = router;
