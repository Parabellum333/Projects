const googleSearch = require('./googleSearch');
const openai = require('./openai');
const Keyword = require('../models/Keyword');
const Ranking = require('../models/Ranking');
const RecommendationService = require('./recommendation');

class RankTrackerService {
  async checkKeywordRanking(keywordId) {
    const keyword = Keyword.findById(keywordId);
    if (!keyword) {
      throw new Error('Keyword not found');
    }

    console.log(`Checking ranking for: ${keyword.keyword}`);
    
    // Get current ranking from Google
    const result = await googleSearch.search(keyword.keyword, keyword.location);
    
    // Save ranking to database
    Ranking.create(keywordId, result.position, result.url);
    
    // Generate recommendations if we have a position
    if (result.position) {
      const recommendations = await openai.generateRecommendations(
        keyword.keyword,
        result.position,
        result.url
      );
      
      // Save recommendations
      RecommendationService.save(keywordId, recommendations);
    }

    return {
      keyword: keyword.keyword,
      position: result.position,
      url: result.url,
      checkedAt: new Date().toISOString()
    };
  }

  async checkAllUserKeywords(userId) {
    const keywords = Keyword.findByUser(userId);
    const results = [];

    for (const keyword of keywords) {
      try {
        const result = await this.checkKeywordRanking(keyword.id);
        results.push(result);
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Error checking keyword ${keyword.keyword}:`, error.message);
        results.push({
          keyword: keyword.keyword,
          error: error.message
        });
      }
    }

    return results;
  }

  async getRankingHistory(keywordId, days = 30) {
    const history = Keyword.getRankingHistory(keywordId, days);
    
    return history.map(record => ({
      position: record.position,
      date: record.checked_at
    })).reverse(); // Oldest first for chart
  }
}

module.exports = new RankTrackerService();
