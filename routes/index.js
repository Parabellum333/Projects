const express = require('express');
const router = express.Router();

// Dashboard home page
router.get('/', (req, res) => {
  res.render('pages/dashboard', {
    title: 'AI All-in-One Platform',
    features: [
      { id: 1, name: 'Content Repurposer', icon: '📝', path: '/content-repurposer' },
      { id: 2, name: 'Lead Generation', icon: '🎯', path: '/lead-gen' },
      { id: 3, name: 'Resume Builder', icon: '📄', path: '/resume-builder' },
      { id: 4, name: 'Meeting Scheduler', icon: '📅', path: '/meeting-scheduler' },
      { id: 5, name: 'Social Media Generator', icon: '📱', path: '/social-media' },
      { id: 6, name: 'Translation', icon: '🌐', path: '/translation' },
      { id: 7, name: 'Legal Summarizer', icon: '⚖️', path: '/legal-doc' },
      { id: 8, name: 'E-commerce Descriptions', icon: '🛒', path: '/ecommerce' },
      { id: 9, name: 'Email Manager', icon: '📧', path: '/email-manager' },
      { id: 10, name: 'Code Assistant', icon: '💻', path: '/code-assistant' }
    ]
  });
});

module.exports = router;
