// Serviciu pentru gestionarea bookmark-urilor
const Database = require('better-sqlite3');

class BookmarkService {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
  }

  // Obține sau creează un utilizator
  getUser(userId) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    let user = stmt.get(userId);
    
    if (!user) {
      const insert = this.db.prepare('INSERT INTO users (id) VALUES (?)');
      insert.run(userId);
      user = { id: userId, created_at: Math.floor(Date.now() / 1000) };
    }
    
    return user;
  }

  // Sincronizează bookmark-urile pentru un utilizator
  syncBookmarks(userId, bookmarks, tags) {
    const transaction = this.db.transaction(() => {
      // Actualizează last_sync
      const updateSync = this.db.prepare(`
        UPDATE users SET last_sync = strftime('%s', 'now') WHERE id = ?
      `);
      updateSync.run(userId);

      // Șterge bookmark-urile vechi și adaugă-le pe cele noi
      const deleteStmt = this.db.prepare('DELETE FROM bookmarks WHERE user_id = ?');
      deleteStmt.run(userId);

      const insertStmt = this.db.prepare(`
        INSERT OR REPLACE INTO bookmarks 
        (id, user_id, title, url, parent_id, date_added, date_modified, synced_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, strftime('%s', 'now'))
      `);

      for (const bm of bookmarks) {
        insertStmt.run(
          bm.id,
          userId,
          bm.title || 'Fără titlu',
          bm.url || '',
          bm.parentId || null,
          bm.dateAdded || null,
          bm.dateGroupModified || null
        );
      }

      // Sincronizează etichetele
      const deleteTags = this.db.prepare('DELETE FROM tags WHERE user_id = ?');
      deleteTags.run(userId);

      const insertTag = this.db.prepare(`
        INSERT OR IGNORE INTO tags (user_id, bookmark_id, name)
        VALUES (?, ?, ?)
      `);

      for (const tag of tags) {
        insertTag.run(userId, tag.bookmarkId, tag.name);
      }

      // Înregistrează în istoric
      const logSync = this.db.prepare(`
        INSERT INTO sync_history (user_id, bookmarks_count, tags_count, status)
        VALUES (?, ?, ?, 'success')
      `);
      logSync.run(userId, bookmarks.length, tags.length);

      return { success: true, count: bookmarks.length };
    });

    return transaction();
  }

  // Obține toate bookmark-urile unui utilizator
  getBookmarks(userId) {
    const stmt = this.db.prepare(`
      SELECT * FROM bookmarks 
      WHERE user_id = ? 
      ORDER BY date_added DESC
    `);
    return stmt.all(userId);
  }

  // Caută bookmark-uri
  searchBookmarks(userId, query) {
    const searchTerm = `%${query}%`;
    const stmt = this.db.prepare(`
      SELECT b.*, GROUP_CONCAT(t.name) as tags
      FROM bookmarks b
      LEFT JOIN tags t ON b.id = t.bookmark_id AND t.user_id = b.user_id
      WHERE b.user_id = ? AND (b.title LIKE ? OR b.url LIKE ?)
      GROUP BY b.id
      ORDER BY b.date_added DESC
    `);
    return stmt.all(userId, searchTerm, searchTerm);
  }

  // Adaugă o etichetă
  addTag(userId, bookmarkId, tagName) {
    const stmt = this.db.prepare(`
      INSERT OR IGNORE INTO tags (user_id, bookmark_id, name)
      VALUES (?, ?, ?)
    `);
    return stmt.run(userId, bookmarkId, tagName.toLowerCase());
  }

  // Elimină o etichetă
  removeTag(userId, bookmarkId, tagName) {
    const stmt = this.db.prepare(`
      DELETE FROM tags 
      WHERE user_id = ? AND bookmark_id = ? AND name = ?
    `);
    return stmt.run(userId, bookmarkId, tagName.toLowerCase());
  }

  // Obține toate etichetele unui utilizator
  getTags(userId) {
    const stmt = this.db.prepare(`
      SELECT DISTINCT name FROM tags WHERE user_id = ? ORDER BY name
    `);
    return stmt.all(userId).map(t => t.name);
  }

  // Obține etichetele pentru un bookmark specific
  getTagsForBookmark(userId, bookmarkId) {
    const stmt = this.db.prepare(`
      SELECT name FROM tags WHERE user_id = ? AND bookmark_id = ?
    `);
    return stmt.all(userId, bookmarkId).map(t => t.name);
  }

  // Creează un folder inteligent
  createSmartFolder(userId, name, category, keywords) {
    const stmt = this.db.prepare(`
      INSERT INTO smart_folders (user_id, name, category, keywords)
      VALUES (?, ?, ?, ?)
    `);
    return stmt.run(userId, name, category, JSON.stringify(keywords));
  }

  // Obține folderele inteligente
  getSmartFolders(userId) {
    const stmt = this.db.prepare('SELECT * FROM smart_folders WHERE user_id = ?');
    return stmt.all(userId);
  }

  // Obține statistici
  getStats(userId) {
    const stats = {};
    
    const bookmarkCount = this.db.prepare(`
      SELECT COUNT(*) as count FROM bookmarks WHERE user_id = ?
    `).get(userId);
    stats.totalBookmarks = bookmarkCount.count;

    const tagCount = this.db.prepare(`
      SELECT COUNT(*) as count FROM tags WHERE user_id = ?
    `).get(userId);
    stats.totalTags = tagCount.count;

    const lastSync = this.db.prepare(`
      SELECT last_sync FROM users WHERE id = ?
    `).get(userId);
    stats.lastSync = lastSync?.last_sync;

    return stats;
  }

  // Închide conexiunea la baza de date
  close() {
    this.db.close();
  }
}

module.exports = BookmarkService;
