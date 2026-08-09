const express = require('express');
const path = require('path');
const session = require('express-session');
const bodyParser = require('body-parser');
const config = require('./config/config');
const db = require('./models/database'); // Initialize database
const authRoutes = require('./routes/auth');
const meetingRoutes = require('./routes/meetings');
const apiRoutes = require('./routes/api');

const app = express();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Passport middleware (from auth routes)
app.use(authRoutes);

// Make user available to all views
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/meetings', meetingRoutes);
app.use('/api', apiRoutes);

// Home page
app.get('/', (req, res) => {
  res.render('index', {
    title: 'Meeting Scheduler',
    user: req.user
  });
});

// Login page
app.get('/login', (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect('/dashboard');
  }
  res.render('login', {
    title: 'Login',
    user: req.user
  });
});

// Dashboard
app.get('/dashboard', authRoutes.isAuthenticated, async (req, res) => {
  try {
    const Meeting = require('./models/Meeting');
    
    const meetings = await new Promise((resolve, reject) => {
      Meeting.findByUserId(req.user.id, (err, meetings) => {
        if (err) reject(err);
        resolve(meetings || []);
      });
    });

    const upcomingMeetings = await new Promise((resolve, reject) => {
      Meeting.getUpcomingMeetings(req.user.id, (err, meetings) => {
        if (err) reject(err);
        resolve(meetings || []);
      });
    });

    res.render('dashboard', {
      title: 'Dashboard',
      user: req.user,
      meetings: meetings.map(m => ({
        ...m,
        start_time_formatted: new Date(m.start_time).toLocaleString(),
        end_time_formatted: new Date(m.end_time).toLocaleString()
      })),
      upcomingMeetings: upcomingMeetings.map(m => ({
        ...m,
        start_time_formatted: new Date(m.start_time).toLocaleString(),
        end_time_formatted: new Date(m.end_time).toLocaleString()
      })),
      stats: {
        totalMeetings: meetings.length,
        upcomingMeetings: upcomingMeetings.length,
        hasGoogleCalendar: !!req.user.google_access_token,
        hasOutlookCalendar: !!req.user.microsoft_access_token
      }
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.render('dashboard', {
      title: 'Dashboard',
      user: req.user,
      meetings: [],
      upcomingMeetings: [],
      stats: {
        totalMeetings: 0,
        upcomingMeetings: 0,
        hasGoogleCalendar: !!req.user.google_access_token,
        hasOutlookCalendar: !!req.user.microsoft_access_token
      }
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Page Not Found',
    user: req.user,
    message: 'The page you are looking for does not exist.'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    title: 'Error',
    user: req.user,
    message: 'Something went wrong!'
  });
});

// Start server
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`Meeting Scheduler app running on http://localhost:${PORT}`);
});

module.exports = app;
