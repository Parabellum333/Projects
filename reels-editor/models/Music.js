const db = require('../database/init');

class MusicModel {
  static getAll() {
    const stmt = db.prepare('SELECT * FROM music_library WHERE is_popular = 1');
    return stmt.all();
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM music_library WHERE id = ?');
    return stmt.get(id);
  }

  static getPopular() {
    const stmt = db.prepare('SELECT * FROM music_library WHERE is_popular = 1 ORDER BY RANDOM() LIMIT 10');
    return stmt.all();
  }

  static add(music) {
    const stmt = db.prepare(`
      INSERT INTO music_library (title, artist, file_path, duration, genre, is_popular)
      VALUES (@title, @artist, @file_path, @duration, @genre, @is_popular)
    `);
    
    return stmt.run({
      title: music.title,
      artist: music.artist,
      file_path: music.file_path,
      duration: music.duration,
      genre: music.genre,
      is_popular: music.is_popular || 0
    });
  }
}

module.exports = MusicModel;
