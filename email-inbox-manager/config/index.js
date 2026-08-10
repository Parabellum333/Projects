require('dotenv').config();

module.exports = {
  google: {
    clientId: process.env.GMAIL_CLIENT_ID,
    clientSecret: process.env.GMAIL_CLIENT_SECRET,
    redirectUri: process.env.GMAIL_REDIRECT_URI,
    scopes: [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.modify'
    ]
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY
  },
  session: {
    secret: process.env.SESSION_SECRET
  },
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development'
};
