const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Ensure database directory exists
const dbDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dbDir, 'ads_monitor.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database');
        initializeDatabase();
    }
});

function initializeDatabase() {
    // Create ads table
    db.run(`
        CREATE TABLE IF NOT EXISTS ads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ad_id TEXT UNIQUE,
            campaign_id TEXT,
            ad_group_id TEXT,
            creative_id TEXT,
            headline TEXT,
            text TEXT,
            cta TEXT,
            image_url TEXT,
            video_url TEXT,
            landing_page_url TEXT,
            country TEXT,
            industry TEXT,
            budget REAL,
            estimated_spend REAL,
            impressions INTEGER,
            clicks INTEGER,
            ctr REAL,
            conversions INTEGER,
            cost_per_conversion REAL,
            status TEXT,
            start_date TEXT,
            end_date TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) console.error('Error creating ads table:', err.message);
        else console.log('Ads table initialized');
    });

    // Create competitors table
    db.run(`
        CREATE TABLE IF NOT EXISTS competitors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            brand_name TEXT UNIQUE,
            tiktok_account_id TEXT,
            industry TEXT,
            country TEXT,
            tracked_since DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_active INTEGER DEFAULT 1
        )
    `, (err) => {
        if (err) console.error('Error creating competitors table:', err.message);
        else console.log('Competitors table initialized');
    });

    // Create ad_performance_history table for trends
    db.run(`
        CREATE TABLE IF NOT EXISTS ad_performance_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ad_id TEXT,
            date DATE,
            impressions INTEGER,
            clicks INTEGER,
            spend REAL,
            conversions INTEGER,
            recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (ad_id) REFERENCES ads(ad_id)
        )
    `, (err) => {
        if (err) console.error('Error creating ad_performance_history table:', err.message);
        else console.log('Ad performance history table initialized');
    });

    // Create indexes for better query performance
    db.run(`CREATE INDEX IF NOT EXISTS idx_ads_country ON ads(country)`, (err) => {
        if (err) console.error('Error creating index:', err.message);
    });

    db.run(`CREATE INDEX IF NOT EXISTS idx_ads_industry ON ads(industry)`, (err) => {
        if (err) console.error('Error creating index:', err.message);
    });

    db.run(`CREATE INDEX IF NOT EXISTS idx_ads_status ON ads(status)`, (err) => {
        if (err) console.error('Error creating index:', err.message);
    });
}

module.exports = db;
