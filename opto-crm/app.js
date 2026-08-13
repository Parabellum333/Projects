require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

// Importare rute
const { router: authRouter } = require('./routes/auth');
const patientsRouter = require('./routes/patients');
const consultationsRouter = require('./routes/consultations');
const appointmentsRouter = require('./routes/appointments');
const dashboardRouter = require('./routes/dashboard');
const subscriptionRouter = require('./routes/subscription');
const { startReminderJobs } = require('./routes/reminders');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Sesiuni
app.use(session({
  secret: process.env.SESSION_SECRET || 'default-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 ore
  }
}));

// Middleware pentru a face user-ul disponibil în toate view-urile
app.use((req, res, next) => {
  res.locals.session = req.session;
  res.locals.requireAuth = true;
  next();
});

// Middleware de autentificare global
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect('/auth/login');
  }
  
  const User = require('./models/User');
  const hasSubscription = User.checkSubscription(req.session.userId);
  
  // Permite accesul la anumite rute fără abonament activ
  const publicRoutes = ['/subscription', '/auth/logout'];
  if (!hasSubscription && !publicRoutes.includes(req.path)) {
    return res.redirect('/subscription');
  }
  
  next();
};

// Rute
app.use('/auth', authRouter);
app.use('/dashboard', requireAuth, dashboardRouter);
app.use('/patients', requireAuth, patientsRouter);
app.use('/consultations', requireAuth, consultationsRouter);
app.use('/appointments', requireAuth, appointmentsRouter);
app.use('/subscription', requireAuth, subscriptionRouter);

// Redirecționare implicită către dashboard sau login
app.get('/', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.redirect('/auth/login');
});

// Pagina 404
app.use((req, res) => {
  res.status(404).send('<h1>404 - Pagina nu a fost găsită</h1><a href="/">Acasă</a>');
});

// Pornire server
app.listen(PORT, () => {
  console.log(`\n🚀 OptoCRM rulează pe http://localhost:${PORT}`);
  console.log(`📊 Mediu: ${process.env.NODE_ENV || 'development'}`);
  
  // Pornește job-urile cron pentru reminder-e
  startReminderJobs();
});

// Gestionare închidere graceful
process.on('SIGINT', () => {
  console.log('\n⏹️  Oprire OptoCRM...');
  const { stopReminderJobs } = require('./routes/reminders');
  stopReminderJobs();
  process.exit(0);
});
