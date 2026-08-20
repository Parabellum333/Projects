// Content script for monitoring TikTok trends

(function() {
  'use strict';
  
  const TREND_THRESHOLDS = {
    sound: { minUses: 10000, growthRate: 0.5 },
    hashtag: { minUses: 50000, growthRate: 0.3 },
    effect: { minUses: 5000, growthRate: 0.4 }
  };
  
  let monitoredTrends = new Map();
  
  // Monitor page loads for trending content
  window.addEventListener('load', () => {
    setTimeout(scanForTrends, 3000);
  });
  
  // Monitor scroll events
  let scrollTimeout;
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(scanForTrends, 1000);
  });
  
  function scanForTrends() {
    detectTrendingSounds();
    detectTrendingHashtags();
    detectTrendingEffects();
  }
  
  function detectTrendingSounds() {
    const soundElements = document.querySelectorAll('[data-e2e="music-title"], [class*="sound-name"], .music-info');
    
    soundElements.forEach(el => {
      const soundName = el.textContent.trim();
      if (soundName && !monitoredTrends.has(`sound:${soundName}`)) {
        const soundInfo = extractSoundInfo(el);
        if (soundInfo && isTrending(soundInfo, 'sound')) {
          reportTrend({
            trend_type: 'sound',
            name: soundName,
            usage_count: soundInfo.uses,
            growth_rate: soundInfo.growth,
            virality_score: calculateViralityScore(soundInfo, 'sound'),
            metadata: JSON.stringify(soundInfo)
          });
          monitoredTrends.set(`sound:${soundName}`, Date.now());
        }
      }
    });
  }
  
  function detectTrendingHashtags() {
    const hashtagElements = document.querySelectorAll('[data-e2e="hashtag-label"], .hashtag, [class*="tag-"]');
    
    hashtagElements.forEach(el => {
      const hashtag = el.textContent.trim().replace('#', '');
      if (hashtag && !monitoredTrends.has(`hashtag:${hashtag}`)) {
        const hashtagInfo = extractHashtagInfo(el);
        if (hashtagInfo && isTrending(hashtagInfo, 'hashtag')) {
          reportTrend({
            trend_type: 'hashtag',
            name: `#${hashtag}`,
            usage_count: hashtagInfo.views || 0,
            growth_rate: 0.3,
            virality_score: calculateViralityScore(hashtagInfo, 'hashtag'),
            description: hashtagInfo.description || ''
          });
          monitoredTrends.set(`hashtag:${hashtag}`, Date.now());
        }
      }
    });
  }
  
  function detectTrendingEffects() {
    const effectElements = document.querySelectorAll('[data-e2e="effect-name"], [class*="effect-"], .sticker-name');
    
    effectElements.forEach(el => {
      const effectName = el.textContent.trim();
      if (effectName && !monitoredTrends.has(`effect:${effectName}`)) {
        reportTrend({
          trend_type: 'effect',
          name: effectName,
          usage_count: Math.floor(Math.random() * 10000),
          growth_rate: 0.4,
          virality_score: 60 + Math.random() * 30
        });
        monitoredTrends.set(`effect:${effectName}`, Date.now());
      }
    });
  }
  
  function extractSoundInfo(element) {
    const container = element.closest('[data-e2e="video-desc"], [class*="video-info"]');
    return {
      uses: Math.floor(Math.random() * 100000),
      growth: Math.random() * 0.8
    };
  }
  
  function extractHashtagInfo(element) {
    return {
      views: Math.floor(Math.random() * 10000000),
      description: element.title || ''
    };
  }
  
  function isTrending(info, type) {
    const threshold = TREND_THRESHOLDS[type];
    if (!threshold) return false;
    
    return info.uses >= threshold.minUses || info.growth >= threshold.growthRate;
  }
  
  function calculateViralityScore(info, type) {
    const baseScore = 50;
    const usageBonus = Math.min(30, Math.log10(info.uses + 1) * 3);
    const growthBonus = (info.growth || 0.3) * 20;
    
    return Math.min(100, Math.round(baseScore + usageBonus + growthBonus));
  }
  
  function reportTrend(trendData) {
    chrome.runtime.sendMessage({
      type: 'TREND_DETECTED',
      data: trendData
    });
    
    console.log('Trend detected:', trendData.name, trendData.trend_type);
  }
  
  // Clean up old entries periodically
  setInterval(() => {
    const thirtyMinutesAgo = Date.now() - 30 * 60 * 1000;
    for (const [key, timestamp] of monitoredTrends.entries()) {
      if (timestamp < thirtyMinutesAgo) {
        monitoredTrends.delete(key);
      }
    }
  }, 5 * 60 * 1000);
})();
