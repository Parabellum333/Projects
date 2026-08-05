const db = require('../models/database');

class Video {
  static findById(id) {
    return db.prepare('SELECT * FROM videos WHERE id = ?').get(id);
  }

  static findByVideoId(videoId) {
    return db.prepare('SELECT * FROM videos WHERE video_id = ?').get(videoId);
  }

  static createOrUpdate(videoData) {
    const stmt = db.prepare(`
      INSERT INTO videos (video_id, title, description, tags, channel_id, channel_title, view_count, like_count, comment_count, seo_score)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(video_id) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      tags = excluded.tags,
      view_count = excluded.view_count,
      like_count = excluded.like_count,
      comment_count = excluded.comment_count,
      seo_score = excluded.seo_score,
      analyzed_at = CURRENT_TIMESTAMP
    `);
    return stmt.run(
      videoData.video_id,
      videoData.title,
      videoData.description,
      JSON.stringify(videoData.tags || []),
      videoData.channel_id,
      videoData.channel_title,
      videoData.view_count,
      videoData.like_count,
      videoData.comment_count,
      videoData.seo_score
    );
  }

  static getRecentAnalyses(limit = 10) {
    return db.prepare('SELECT * FROM videos ORDER BY analyzed_at DESC LIMIT ?').all(limit);
  }

  static searchByChannel(channelId, limit = 20) {
    return db.prepare('SELECT * FROM videos WHERE channel_id = ? ORDER BY analyzed_at DESC LIMIT ?').all(channelId, limit);
  }
}

module.exports = Video;
