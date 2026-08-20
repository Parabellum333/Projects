const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '../database.sqlite');

let db;

const initialize = () => {
    return new Promise((resolve, reject) => {
        db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
            if (err) {
                reject(err);
            } else {
                console.log('Connected to SQLite database');
                createTables().then(resolve).catch(reject);
            }
        });
    });
};

const createTables = () => {
    return new Promise((resolve, reject) => {
        const sql = `
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tiktok_user_id TEXT UNIQUE,
                username TEXT,
                display_name TEXT,
                avatar_url TEXT,
                access_token TEXT,
                refresh_token TEXT,
                token_expires_at INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS follower_stats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                follower_count INTEGER,
                following_count INTEGER,
                likes_count INTEGER,
                video_count INTEGER,
                recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS videos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                video_id TEXT,
                description TEXT,
                view_count INTEGER,
                like_count INTEGER,
                comment_count INTEGER,
                share_count INTEGER,
                play_count INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS demographics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                age_group TEXT,
                percentage REAL,
                gender TEXT,
                country TEXT,
                recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS competitors (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                competitor_username TEXT,
                competitor_user_id TEXT,
                tracked_since DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );

            CREATE INDEX IF NOT EXISTS idx_follower_stats_user ON follower_stats(user_id);
            CREATE INDEX IF NOT EXISTS idx_follower_stats_recorded ON follower_stats(recorded_at);
            CREATE INDEX IF NOT EXISTS idx_videos_user ON videos(user_id);
            CREATE INDEX IF NOT EXISTS idx_demographics_user ON demographics(user_id);
        `;

        db.exec(sql, (err) => {
            if (err) {
                reject(err);
            } else {
                console.log('Database tables created');
                resolve();
            }
        });
    });
};

const getDb = () => db;

module.exports = {
    initialize,
    getDb
};
