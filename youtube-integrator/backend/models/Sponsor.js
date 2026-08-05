const db = require('../models/database');

class Sponsor {
  static findByVideoId(videoId) {
    return db.prepare('SELECT * FROM sponsors WHERE video_id = ? ORDER BY start_time').all(videoId);
  }

  static create(sponsorData) {
    const stmt = db.prepare(`
      INSERT INTO sponsors (video_id, category, start_time, end_time, votes, locked)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      sponsorData.video_id,
      sponsorData.category,
      sponsorData.start_time,
      sponsorData.end_time,
      sponsorData.votes || 0,
      sponsorData.locked || 0
    );
  }

  static bulkCreate(videoId, segments) {
    const insertStmt = db.prepare(`
      INSERT INTO sponsors (video_id, category, start_time, end_time, votes, locked)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((segments) => {
      for (const segment of segments) {
        insertStmt.run(
          videoId,
          segment.category,
          segment.startTime,
          segment.endTime,
          segment.votes || 0,
          segment.locked || 0
        );
      }
    });

    insertMany(segments);
  }

  static updateVotes(segmentId, voteChange) {
    const stmt = db.prepare(`
      UPDATE sponsors SET votes = votes + ? WHERE id = ?
    `);
    return stmt.run(voteChange, segmentId);
  }
}

module.exports = Sponsor;
