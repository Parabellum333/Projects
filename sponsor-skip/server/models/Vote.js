const db = require('../database');

const VoteModel = {
  create({ segmentId, userId, voteType }) {
    // Check if user already voted on this segment
    const existingVote = db.prepare('SELECT * FROM votes WHERE segmentId = ? AND userId = ?').get(segmentId, userId);
    
    if (existingVote) {
      // Update existing vote
      const stmt = db.prepare('UPDATE votes SET voteType = ?, createdAt = CURRENT_TIMESTAMP WHERE segmentId = ? AND userId = ?');
      stmt.run(voteType, segmentId, userId);
      
      // Update segment votes
      const segment = db.prepare('SELECT * FROM segments WHERE id = ?').get(segmentId);
      const newVotes = segment.votes - existingVote.voteType + voteType;
      db.prepare('UPDATE segments SET votes = ? WHERE id = ?').run(newVotes, segmentId);
    } else {
      // Create new vote
      const stmt = db.prepare('INSERT INTO votes (segmentId, userId, voteType) VALUES (?, ?, ?)');
      stmt.run(segmentId, userId, voteType);
      
      // Update segment votes
      const segment = db.prepare('SELECT * FROM segments WHERE id = ?').get(segmentId);
      db.prepare('UPDATE segments SET votes = ? WHERE id = ?').run(segment.votes + voteType, segmentId);
    }
    
    return this.getSegmentVotes(segmentId);
  },

  getSegmentVotes(segmentId) {
    const segment = db.prepare('SELECT * FROM segments WHERE id = ?').get(segmentId);
    return {
      segmentId,
      votes: segment.votes,
      upvotes: this.getCountByType(segmentId, 1),
      downvotes: this.getCountByType(segmentId, -1)
    };
  },

  getCountByType(segmentId, voteType) {
    const result = db.prepare('SELECT COUNT(*) as count FROM votes WHERE segmentId = ? AND voteType = ?').get(segmentId, voteType);
    return result.count;
  },

  getUserVote(segmentId, userId) {
    const vote = db.prepare('SELECT * FROM votes WHERE segmentId = ? AND userId = ?').get(segmentId, userId);
    return vote ? vote.voteType : 0;
  }
};

module.exports = VoteModel;
