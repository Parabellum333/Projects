const db = require('../config/database');
const TikTokAPI = require('./tiktok-api-service');
const EmailService = require('./email-service');

class TrendService {
  // Obține toate trend-urile cu filtre
  async getTrends(filters = {}) {
    return new Promise((resolve, reject) => {
      const { type, category, country, limit = 50, offset = 0 } = filters;
      
      let query = 'SELECT * FROM trends WHERE 1=1';
      const params = [];

      if (type) {
        query += ' AND type = ?';
        params.push(type);
      }

      if (category) {
        query += ' AND category = ?';
        params.push(category);
      }

      if (country && country !== 'global') {
        query += ' AND (country = ? OR country = "global")';
        params.push(country.toLowerCase());
      }

      query += ' ORDER BY trend_score DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Obține un trend după ID
  async getTrendById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM trends WHERE id = ?', [id], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Adaugă sau actualizează un trend
  async upsertTrend(trendData) {
    return new Promise((resolve, reject) => {
      const { type, name, category, country, views, likes, shares, video_count } = trendData;
      
      const trendScore = TikTokAPI.calculateTrendScore(views, likes, video_count);
      const isViral = views >= (parseInt(process.env.DEFAULT_VIEW_THRESHOLD) || 100000) ? 1 : 0;

      // Verifică dacă există deja
      db.get('SELECT id FROM trends WHERE type = ? AND name = ? AND country = ?', 
        [type, name, country?.toLowerCase() || 'global'], 
        (err, existing) => {
          if (err) {
            reject(err);
            return;
          }

          if (existing) {
            // Actualizează trend-ul existent
            db.run(`
              UPDATE trends SET
                views = ?, likes = ?, shares = ?, video_count = ?,
                trend_score = ?, is_viral = ?, updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `, [views, likes, shares, video_count, trendScore, isViral, existing.id], 
            (err) => {
              if (err) reject(err);
              else resolve(existing.id);
            });
          } else {
            // Inserează trend nou
            db.run(`
              INSERT INTO trends (type, name, category, country, views, likes, shares, video_count, trend_score, is_viral)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [type, name, category, country?.toLowerCase() || 'global', views, likes, shares, video_count, trendScore, isViral],
            function(err) {
              if (err) reject(err);
              else resolve(this.lastID);
            });
          }
        }
      );
    });
  }

  // Înregistrează istoric pentru un trend
  async recordTrendHistory(trendId) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM trends WHERE id = ?', [trendId], (err, trend) => {
        if (err || !trend) {
          reject(err || new Error('Trend not found'));
          return;
        }

        db.run(`
          INSERT INTO trend_history (trend_id, views, likes, shares, video_count, trend_score)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [trendId, trend.views, trend.likes, trend.shares, trend.video_count, trend.trend_score],
        (err) => {
          if (err) reject(err);
          else resolve(true);
        });
      });
    });
  }

  // Obține istoricul unui trend
  async getTrendHistory(trendId, days = 30) {
    return new Promise((resolve, reject) => {
      db.all(`
        SELECT * FROM trend_history 
        WHERE trend_id = ? AND recorded_at >= datetime('now', '-${days} days')
        ORDER BY recorded_at DESC
      `, [trendId], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Obține top trend-uri
  async getTopTrends(limit = 10, type = null) {
    return new Promise((resolve, reject) => {
      let query = `
        SELECT * FROM trends 
        WHERE is_viral = 1
      `;
      const params = [];

      if (type) {
        query += ' AND type = ?';
        params.push(type);
      }

      query += ' ORDER BY trend_score DESC LIMIT ?';
      params.push(limit);

      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Verifică și trimite alerte pentru trend-uri virale
  async checkAndSendAlerts() {
    try {
      // Obține trend-uri virale ne-notificate
      const viralTrends = await new Promise((resolve, reject) => {
        db.all(`
          SELECT * FROM trends 
          WHERE is_viral = 1 AND notified = 0
          ORDER BY trend_score DESC
        `, [], (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });

      // Obține utilizatorii cu alerte active
      const userAlerts = await new Promise((resolve, reject) => {
        db.all('SELECT * FROM user_alerts WHERE is_active = 1', [], (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });

      for (const trend of viralTrends) {
        for (const alert of userAlerts) {
          // Verifică dacă trend-ul corespunde preferințelor utilizatorului
          const matchesType = !alert.trend_type || alert.trend_type === trend.type;
          const matchesCategory = !alert.category || alert.category === trend.category;
          const matchesCountry = !alert.country || alert.country === trend.country || trend.country === 'global';
          const exceedsViews = trend.views >= alert.view_threshold;
          const exceedsLikes = trend.likes >= alert.like_threshold;

          if (matchesType && matchesCategory && matchesCountry && (exceedsViews || exceedsLikes)) {
            // Trimite email
            const sent = await EmailService.sendTrendAlert(alert.email, trend);
            
            if (sent) {
              // Înregistrează notificarea
              await new Promise((resolve, reject) => {
                db.run(`
                  INSERT INTO notifications (user_email, trend_id, trend_name, trend_type, message)
                  VALUES (?, ?, ?, ?, ?)
                `, [alert.email, trend.id, trend.name, trend.type, `Trend-ul ${trend.name} a depășit pragul!`],
                (err) => {
                  if (err) reject(err);
                  else resolve(true);
                });
              });

              // Marchează trend-ul ca notificat
              db.run('UPDATE trends SET notified = 1 WHERE id = ?', [trend.id]);
            }
          }
        }
      }

      return viralTrends.length;
    } catch (error) {
      console.error('Eroare la verificarea alertelor:', error.message);
      return 0;
    }
  }

  // Adaugă o alertă pentru utilizator
  async addUserAlert(alertData) {
    return new Promise((resolve, reject) => {
      const { email, trend_type, category, country, view_threshold, like_threshold } = alertData;

      db.run(`
        INSERT INTO user_alerts (email, trend_type, category, country, view_threshold, like_threshold)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [email, trend_type || null, category || null, country || null, 
          view_threshold || 100000, like_threshold || 10000],
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  }

  // Obține alertele unui utilizator
  async getUserAlerts(email) {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM user_alerts WHERE email = ? ORDER BY created_at DESC', [email], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Șterge o alertă
  async deleteAlert(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM user_alerts WHERE id = ?', [id], (err) => {
        if (err) reject(err);
        else resolve(true);
      });
    });
  }

  // Obține notificările unui utilizator
  async getUserNotifications(email, limit = 20) {
    return new Promise((resolve, reject) => {
      db.all(`
        SELECT * FROM notifications 
        WHERE user_email = ? 
        ORDER BY sent_at DESC 
        LIMIT ?
      `, [email, limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Sincronizează trend-uri de la TikTok API
  async syncTrends(country = 'US') {
    try {
      const trends = await TikTokAPI.getAllTrends(country);
      
      for (const trend of trends) {
        const trendId = await this.upsertTrend({
          type: trend.type,
          name: trend.name,
          category: trend.category,
          country: country,
          views: trend.views,
          likes: trend.likes,
          shares: trend.shares || 0,
          video_count: trend.video_count
        });

        // Înregistrează în istoric
        await this.recordTrendHistory(trendId);
      }

      return trends.length;
    } catch (error) {
      console.error('Eroare la sincronizarea trend-urilor:', error.message);
      return 0;
    }
  }

  // Obține statistici generale
  async getStats() {
    return new Promise((resolve, reject) => {
      const stats = {};

      db.get('SELECT COUNT(*) as total, SUM(is_viral) as viral FROM trends', [], (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        stats.totalTrends = row.total;
        stats.viralTrends = row.viral || 0;

        db.get('SELECT type, COUNT(*) as count FROM trends GROUP BY type', [], (err, row) => {
          if (!err && row) {
            stats.byType = {};
            stats.byType[row.type] = row.count;
          }

          db.get('SELECT COUNT(*) as today FROM trend_history WHERE DATE(recorded_at) = DATE("now")', [], (err, row) => {
            if (!err) {
              stats.todayRecords = row?.today || 0;
            }
            resolve(stats);
          });
        });
      });
    });
  }
}

module.exports = new TrendService();
