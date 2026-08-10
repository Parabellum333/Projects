const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'influencers.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create influencers table
db.exec(`
  CREATE TABLE IF NOT EXISTS influencers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL,
    username TEXT NOT NULL,
    display_name TEXT,
    followers INTEGER DEFAULT 0,
    niche TEXT,
    country TEXT,
    email TEXT,
    profile_url TEXT,
    avatar_url TEXT,
    engagement_rate REAL,
    avg_views INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create searches table
db.exec(`
  CREATE TABLE IF NOT EXISTS searches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    query TEXT,
    platform TEXT,
    filters TEXT,
    results_count INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create outreach_messages table
db.exec(`
  CREATE TABLE IF NOT EXISTS outreach_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    influencer_id INTEGER,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'draft',
    sent_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
  )
`);

// Create fit_scores table
db.exec(`
  CREATE TABLE IF NOT EXISTS fit_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    influencer_id INTEGER,
    campaign_criteria TEXT,
    fit_score REAL NOT NULL,
    score_breakdown TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers(id) ON DELETE CASCADE
  )
`);

// Create indexes for better performance
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_influencers_platform ON influencers(platform);
  CREATE INDEX IF NOT EXISTS idx_influencers_niche ON influencers(niche);
  CREATE INDEX IF NOT EXISTS idx_influencers_country ON influencers(country);
  CREATE INDEX IF NOT EXISTS idx_influencers_followers ON influencers(followers);
  CREATE INDEX IF NOT EXISTS idx_outreach_influencer ON outreach_messages(influencer_id);
  CREATE INDEX IF NOT EXISTS idx_fit_scores_influencer ON fit_scores(influencer_id);
`);

console.log('Database initialized successfully!');

module.exports = db;
