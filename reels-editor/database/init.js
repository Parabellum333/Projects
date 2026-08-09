const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'database', 'reels.db');
const db = new Database(dbPath);

// Creare tabele
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    original_video_path TEXT,
    trimmed_video_path TEXT,
    music_path TEXT,
    subtitles TEXT,
    effects TEXT,
    filters TEXT,
    final_video_path TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS music_library (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    artist TEXT,
    file_path TEXT NOT NULL,
    duration INTEGER,
    genre TEXT,
    is_popular INTEGER DEFAULT 1
  )
`);

// Inserare muzică de exemplu
const sampleMusic = [
  { title: 'Summer Vibes', artist: 'DJ Sun', file_path: '/audio/summer_vibes.mp3', duration: 180, genre: 'Pop' },
  { title: 'Night Drive', artist: 'Synthwave King', file_path: '/audio/night_drive.mp3', duration: 200, genre: 'Electronic' },
  { title: 'Chill Beats', artist: 'Lo-Fi Master', file_path: '/audio/chill_beats.mp3', duration: 150, genre: 'Lo-Fi' },
  { title: 'Energy Boost', artist: 'Workout Pro', file_path: '/audio/energy_boost.mp3', duration: 165, genre: 'EDM' },
  { title: 'Acoustic Dreams', artist: 'Guitar Hero', file_path: '/audio/acoustic_dreams.mp3', duration: 190, genre: 'Acoustic' }
];

const insertMusic = db.prepare(`
  INSERT OR IGNORE INTO music_library (title, artist, file_path, duration, genre, is_popular)
  VALUES (@title, @artist, @file_path, @duration, @genre, @is_popular)
`);

for (const music of sampleMusic) {
  insertMusic.run({ ...music, is_popular: 1 });
}

console.log('Baza de date inițializată cu succes!');

module.exports = db;
