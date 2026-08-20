const express = require('express');
const router = express.Router();

// Landing page
router.get('/', (req, res) => {
  res.render('pages/index', { 
    title: 'Instagram All-in-One Automation Platform',
    features: [
      { icon: '🤖', name: 'DM Automation Bot', desc: 'Automated personalized DMs' },
      { icon: '💬', name: 'Story Auto-Reply', desc: 'Instant story response' },
      { icon: '📥', name: 'Comment-to-DM', desc: 'Convert comments to leads' },
      { icon: '📅', name: 'Content Scheduler', desc: 'Schedule posts & stories' },
      { icon: '🎨', name: 'Story Templates', desc: 'AI-generated templates' },
      { icon: '📊', name: 'Analytics & Reports', desc: 'PDF insights & reports' },
      { icon: '#️⃣', name: 'Hashtag Generator', desc: 'Optimized hashtags' },
      { icon: '📈', name: 'Follower Tracker', desc: 'Growth monitoring' },
      { icon: '🎬', name: 'Reels Editor AI', desc: 'AI-powered video editing' },
      { icon: '👋', name: 'Welcome DM Flow', desc: 'Auto welcome messages' }
    ]
  });
});

// Features page
router.get('/features', (req, res) => {
  res.render('pages/features', { title: 'Features' });
});

// Pricing page
router.get('/pricing', (req, res) => {
  res.render('pages/pricing', { title: 'Pricing' });
});

module.exports = router;
