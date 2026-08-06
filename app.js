const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const session = require('express-session');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes
const indexRoutes = require('./routes/index');
const contentRepurposerRoutes = require('./routes/contentRepurposer');
const leadGenRoutes = require('./routes/leadGen');
const resumeBuilderRoutes = require('./routes/resumeBuilder');
const meetingSchedulerRoutes = require('./routes/meetingScheduler');
const socialMediaRoutes = require('./routes/socialMedia');
const translationRoutes = require('./routes/translation');
const legalDocRoutes = require('./routes/legalDoc');
const ecommerceRoutes = require('./routes/ecommerce');
const emailManagerRoutes = require('./routes/emailManager');
const codeAssistantRoutes = require('./routes/codeAssistant');

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'ai-platform-secret-key-2024',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

// Routes
app.use('/', indexRoutes);
app.use('/api/content-repurposer', contentRepurposerRoutes);
app.use('/api/lead-gen', leadGenRoutes);
app.use('/api/resume-builder', resumeBuilderRoutes);
app.use('/api/meeting-scheduler', meetingSchedulerRoutes);
app.use('/api/social-media', socialMediaRoutes);
app.use('/api/translation', translationRoutes);
app.use('/api/legal-doc', legalDocRoutes);
app.use('/api/ecommerce', ecommerceRoutes);
app.use('/api/email-manager', emailManagerRoutes);
app.use('/api/code-assistant', codeAssistantRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('pages/error', {
    message: 'Page not found',
    error: 'The requested page does not exist'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`AI All-in-One Platform running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('Available features:');
  console.log('  1. Content Repurposer');
  console.log('  2. Lead Generation Agent');
  console.log('  3. Resume & Cover Letter Builder');
  console.log('  4. Meeting Scheduler');
  console.log('  5. Social Media Post Generator');
  console.log('  6. Translation & Localization');
  console.log('  7. Legal Document Summarizer');
  console.log('  8. E-commerce Product Description');
  console.log('  9. Email Inbox Manager');
  console.log('  10. Code Assistant');
});

module.exports = app;
