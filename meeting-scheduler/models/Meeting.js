const db = require('../models/database');

class Meeting {
  static create(meetingData, callback) {
    const { user_id, title, description, start_time, end_time, location, calendar_provider, calendar_event_id } = meetingData;
    const sql = `
      INSERT INTO meetings (user_id, title, description, start_time, end_time, location, calendar_provider, calendar_event_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    db.run(sql, [user_id, title, description || null, start_time, end_time, location || null, calendar_provider, calendar_event_id || null], function(err) {
      if (err) return callback(err);
      callback(null, { id: this.lastID, ...meetingData });
    });
  }

  static findById(id, callback) {
    db.get('SELECT * FROM meetings WHERE id = ?', [id], callback);
  }

  static findByUserId(userId, callback) {
    db.all('SELECT * FROM meetings WHERE user_id = ? ORDER BY start_time DESC', [userId], callback);
  }

  static update(id, meetingData, callback) {
    const { title, description, start_time, end_time, location, status } = meetingData;
    const sql = `
      UPDATE meetings 
      SET title = COALESCE(?, title),
          description = COALESCE(?, description),
          start_time = COALESCE(?, start_time),
          end_time = COALESCE(?, end_time),
          location = COALESCE(?, location),
          status = COALESCE(?, status),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    db.run(sql, [title, description, start_time, end_time, location, status, id], callback);
  }

  static delete(id, callback) {
    db.run('DELETE FROM meetings WHERE id = ?', [id], callback);
  }

  static addParticipant(meetingId, participantData, callback) {
    const { email, name, calendar_provider } = participantData;
    const sql = `
      INSERT INTO meeting_participants (meeting_id, email, name, calendar_provider)
      VALUES (?, ?, ?, ?)
    `;
    db.run(sql, [meetingId, email, name || null, calendar_provider], callback);
  }

  static getParticipants(meetingId, callback) {
    db.all('SELECT * FROM meeting_participants WHERE meeting_id = ?', [meetingId], callback);
  }

  static updateParticipantStatus(meetingId, email, status, callback) {
    const sql = `
      UPDATE meeting_participants 
      SET status = ?
      WHERE meeting_id = ? AND email = ?
    `;
    db.run(sql, [status, meetingId, email], callback);
  }

  static getUpcomingMeetings(userId, callback) {
    const sql = `
      SELECT * FROM meetings 
      WHERE user_id = ? AND start_time >= datetime('now')
      ORDER BY start_time ASC
    `;
    db.all(sql, [userId], callback);
  }

  static getAllWithParticipants(callback) {
    const sql = `
      SELECT m.*, u.email as organizer_email, u.name as organizer_name
      FROM meetings m
      JOIN users u ON m.user_id = u.id
      ORDER BY m.start_time DESC
    `;
    db.all(sql, callback);
  }
}

module.exports = Meeting;
