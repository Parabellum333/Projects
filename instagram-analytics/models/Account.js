const db = require('../config/database');

class Account {
  // Obține toate conturile
  static getAll(callback) {
    db.all('SELECT * FROM accounts ORDER BY connected_at DESC', callback);
  }

  // Obține un cont după ID
  static getById(id, callback) {
    db.get('SELECT * FROM accounts WHERE id = ?', [id], callback);
  }

  // Obține un cont după Instagram User ID
  static getByInstagramId(instagramUserId, callback) {
    db.get('SELECT * FROM accounts WHERE instagram_user_id = ?', [instagramUserId], callback);
  }

  // Adaugă sau actualizează un cont
  static upsert(accountData, callback) {
    const {
      instagram_user_id,
      username,
      access_token,
      token_expires_at,
      profile_picture_url,
      followers_count,
      following_count,
      media_count,
      website,
      biography
    } = accountData;

    db.run(`
      INSERT INTO accounts (
        instagram_user_id, username, access_token, token_expires_at,
        profile_picture_url, followers_count, following_count, media_count,
        website, biography, last_synced_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(instagram_user_id) DO UPDATE SET
        username = excluded.username,
        access_token = excluded.access_token,
        token_expires_at = excluded.token_expires_at,
        profile_picture_url = excluded.profile_picture_url,
        followers_count = excluded.followers_count,
        following_count = excluded.following_count,
        media_count = excluded.media_count,
        website = excluded.website,
        biography = excluded.biography,
        last_synced_at = CURRENT_TIMESTAMP
      WHERE instagram_user_id = ?
    `, [
      instagram_user_id, username, access_token, token_expires_at,
      profile_picture_url, followers_count, following_count, media_count,
      website, biography, instagram_user_id
    ], function(err) {
      if (callback) callback(err, this);
    });
  }

  // Actualizează numărul de followers
  static updateFollowers(id, followersCount, callback) {
    db.run(
      'UPDATE accounts SET followers_count = ?, last_synced_at = CURRENT_TIMESTAMP WHERE id = ?',
      [followersCount, id],
      callback
    );
  }

  // Șterge un cont
  static delete(id, callback) {
    db.run('DELETE FROM accounts WHERE id = ?', [id], callback);
  }

  // Obține contul activ (primul din listă)
  static getActive(callback) {
    db.get('SELECT * FROM accounts ORDER BY connected_at DESC LIMIT 1', callback);
  }
}

module.exports = Account;
