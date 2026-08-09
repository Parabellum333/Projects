const express = require('express');
const router = express.Router();
const statsModel = require('../models/stats');
const { createObjectCsvWriter } = require('csv-writer');
const path = require('path');
const fs = require('fs');

// Export data to CSV
router.get('/export', (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const stats = statsModel.getStatsByDays(days);
        
        if (!stats || stats.length === 0) {
            return res.status(404).json({ error: 'No data available for export' });
        }

        // Create CSV writer
        const csvWriter = createObjectCsvWriter({
            header: [
                { id: 'date', title: 'Data' },
                { id: 'followers_count', title: 'Număr Followeri' },
                { id: 'followers_gained', title: 'Followeri Câștigați' },
                { id: 'followers_lost', title: 'Followeri Pierduți' },
                { id: 'net_change', title: 'Schimbare Netă' }
            ],
            path: path.join(__dirname, '..', 'data', 'export.csv')
        });

        // Prepare data for CSV
        const records = stats.map(stat => ({
            date: stat.date,
            followers_count: stat.followers_count,
            followers_gained: stat.followers_gained,
            followers_lost: stat.followers_lost,
            net_change: stat.followers_gained - stat.followers_lost
        }));

        // Write CSV file
        csvWriter.writeRecords(records)
            .then(() => {
                // Send file for download
                const filePath = path.join(__dirname, '..', 'data', 'export.csv');
                res.download(filePath, `instagram_followers_${new Date().toISOString().split('T')[0]}.csv`, (err) => {
                    if (err) {
                        console.error('Download error:', err);
                    }
                    // Clean up file after download
                    fs.unlink(filePath, (unlinkErr) => {
                        if (unlinkErr) console.error('File cleanup error:', unlinkErr);
                    });
                });
            })
            .catch(err => {
                console.error('CSV export error:', err);
                res.status(500).json({ error: 'Failed to export CSV' });
            });
    } catch (error) {
        console.error('Export error:', error);
        res.status(500).json({ error: 'Failed to export data' });
    }
});

// Export as JSON
router.get('/export-json', (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const stats = statsModel.getStatsByDays(days);
        
        if (!stats || stats.length === 0) {
            return res.status(404).json({ error: 'No data available for export' });
        }

        const exportData = {
            exportDate: new Date().toISOString(),
            period: `${days} days`,
            totalRecords: stats.length,
            summary: {
                currentFollowers: stats[stats.length - 1]?.followers_count || 0,
                totalGained: stats.reduce((sum, s) => sum + s.followers_gained, 0),
                totalLost: stats.reduce((sum, s) => sum + s.followers_lost, 0),
                averageDailyGrowth: (stats.reduce((sum, s) => sum + (s.followers_gained - s.followers_lost), 0) / stats.length).toFixed(2)
            },
            data: stats
        };

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="instagram_followers_${new Date().toISOString().split('T')[0]}.json"`);
        res.json(exportData);
    } catch (error) {
        console.error('JSON export error:', error);
        res.status(500).json({ error: 'Failed to export data' });
    }
});

module.exports = router;
