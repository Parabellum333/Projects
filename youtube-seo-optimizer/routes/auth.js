const express = require('express');
const passport = require('passport');
const router = express.Router();
const { getDatabase } = require('../models/database');

// Initiate OAuth flow
router.get('/youtube', passport.authenticate('google', {
    scope: ['https://www.googleapis.com/auth/youtube.readonly']
}));

// OAuth callback
router.get('/youtube/callback', 
    passport.authenticate('google', { failureRedirect: '/' }),
    (req, res) => {
        // Save user to database
        const db = getDatabase();
        const stmt = db.prepare(`
            INSERT OR REPLACE INTO users (google_id, email, name, avatar)
            VALUES (?, ?, ?, ?)
        `);
        
        const user = req.user.profile;
        stmt.run(
            user.id,
            user.emails[0]?.value || null,
            user.displayName,
            user.photos[0]?.value || null
        );

        // Update admin stats
        try {
            const countStmt = db.prepare('SELECT COUNT(*) as count FROM users');
            const result = countStmt.get();
            
            const upsertStat = db.prepare(`
                INSERT OR REPLACE INTO admin_stats (metric_name, metric_value, updated_at)
                VALUES ('total_users', ?, CURRENT_TIMESTAMP)
            `);
            upsertStat.run(result.count);
        } catch (err) {
            console.error('Error updating stats:', err);
        }

        res.redirect('/');
    }
);

// Logout
router.get('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) { return next(err); }
        res.redirect('/');
    });
});

module.exports = router;
