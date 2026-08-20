/**
 * Detector de trafic sintetic - Botnet-uri și AI Agents
 * Implementează euristici pentru detectarea click-urilor non-umane
 */

class TrafficFilter {
  constructor() {
    // Pattern-uri cunoscute de bot-uri
    this.knownBotPatterns = [
      /bot/i,
      /crawler/i,
      /spider/i,
      /scraper/i,
      /headless/i,
      /phantom/i,
      /selenium/i,
      /puppeteer/i,
      /playwright/i,
      /curl/i,
      /wget/i,
      /python/i,
      /java/i,
      /httpclient/i
    ];

    // Headless browser indicators
    this.headlessIndicators = [
      'webdriver',
      'headless',
      'phantomjs',
      'slimerjs'
    ];
  }

  /**
   * Analizează User Agent-ul pentru a detecta boți
   */
  analyzeUserAgent(userAgent) {
    if (!userAgent) return { isBot: false, reason: null };

    for (const pattern of this.knownBotPatterns) {
      if (pattern.test(userAgent)) {
        return {
          isBot: true,
          reason: 'known_bot_ua',
          details: `User Agent match: ${pattern}`
        };
      }
    }

    // Detectare headless browser
    const uaLower = userAgent.toLowerCase();
    for (const indicator of this.headlessIndicators) {
      if (uaLower.includes(indicator)) {
        return {
          isBot: true,
          reason: 'headless_browser',
          details: `Headless indicator: ${indicator}`
        };
      }
    }

    return { isBot: false, reason: null };
  }

  /**
   * Analizează timing-ul dintre click-uri
   * Click-urile umane au variații naturale, boții au timing uniform
   */
  analyzeClickTiming(clickTimestamps) {
    if (!clickTimestamps || clickTimestamps.length < 2) {
      return { isBot: false, reason: null };
    }

    const timeDifferences = [];
    for (let i = 1; i < clickTimestamps.length; i++) {
      timeDifferences.push(clickTimestamps[i] - clickTimestamps[i - 1]);
    }

    // Verificare click-uri prea rapide (< 100ms)
    const rapidClicks = timeDifferences.filter(diff => diff < 100);
    if (rapidClicks.length > timeDifferences.length * 0.3) {
      return {
        isBot: true,
        reason: 'rapid_clicks',
        details: `${rapidClicks.length} click-uri sub 100ms din ${timeDifferences.length}`
      };
    }

    // Verificare timing uniform (deviație standard mică)
    const avgTime = timeDifferences.reduce((a, b) => a + b, 0) / timeDifferences.length;
    const variance = timeDifferences.reduce((sum, diff) => sum + Math.pow(diff - avgTime, 2), 0) / timeDifferences.length;
    const stdDev = Math.sqrt(variance);

    // Dacă deviația standard e foarte mică față de medie, probabil e bot
    if (avgTime > 0 && stdDev / avgTime < 0.1 && timeDifferences.length >= 5) {
      return {
        isBot: true,
        reason: 'uniform_timing',
        details: `Timing prea uniform: avg=${avgTime.toFixed(2)}ms, stddev=${stdDev.toFixed(2)}ms`
      };
    }

    return { isBot: false, reason: null };
  }

  /**
   * Detectare comportament headless prin proprietăți JavaScript
   */
  detectHeadlessBrowser(browserData) {
    if (!browserData) return { isBot: false, reason: null };

    const indicators = [];

    // Verificare navigator.webdriver
    if (browserData.webdriver === true) {
      indicators.push('navigator.webdriver');
    }

    // Verificare plugins (boții au de obicei 0 plugins)
    if (browserData.plugins === 0) {
      indicators.push('no_plugins');
    }

    // Verificare languages (boții au de obicei o singură limbă sau none)
    if (!browserData.languages || browserData.languages.length === 0) {
      indicators.push('no_languages');
    }

    // Verificare screen properties (boții au uneori valori neobișnuite)
    if (browserData.screenHeight === 0 || browserData.screenWidth === 0) {
      indicators.push('zero_screen_size');
    }

    if (indicators.length >= 2) {
      return {
        isBot: true,
        reason: 'headless_browser',
        details: `Headless indicators: ${indicators.join(', ')}`
      };
    }

    return { isBot: false, reason: null };
  }

  /**
   * Analiză IP address pentru proxy-uri și datacenter-e
   */
  analyzeIPAddress(ipAddress) {
    if (!ipAddress) return { isBot: false, reason: null };

    // Verificare IP-uri de datacenter (simplificat)
    const datacenterRanges = [
      /^45\./, // Unele range-uri de datacenter
      /^185\./,
      /^23\.\d+\.\d+\.\d+$/ // AWS range parțial
    ];

    for (const range of datacenterRanges) {
      if (range.test(ipAddress)) {
        return {
          isBot: true,
          reason: 'datacenter_ip',
          details: `IP din range de datacenter: ${ipAddress}`
        };
      }
    }

    return { isBot: false, reason: null };
  }

  /**
   * Funcția principală de filtrare - combină toate euristicile
   */
  filterTrafficData(trafficData) {
    const results = {
      isBot: false,
      reasons: [],
      confidence: 0,
      humanSignal: true
    };

    // 1. Analiză User Agent
    const uaResult = this.analyzeUserAgent(trafficData.userAgent);
    if (uaResult.isBot) {
      results.isBot = true;
      results.reasons.push(uaResult.reason);
      results.confidence += 0.4;
    }

    // 2. Analiză click timing
    const timingResult = this.analyzeClickTiming(trafficData.clickTimestamps);
    if (timingResult.isBot) {
      results.isBot = true;
      results.reasons.push(timingResult.reason);
      results.confidence += 0.3;
    }

    // 3. Analiză headless browser
    const headlessResult = this.detectHeadlessBrowser(trafficData.browserData);
    if (headlessResult.isBot) {
      results.isBot = true;
      results.reasons.push(headlessResult.reason);
      results.confidence += 0.3;
    }

    // 4. Analiză IP
    const ipResult = this.analyzeIPAddress(trafficData.ipAddress);
    if (ipResult.isBot) {
      results.isBot = true;
      results.reasons.push(ipResult.reason);
      results.confidence += 0.2;
    }

    // Determinare dacă e semnal uman
    results.humanSignal = !results.isBot || results.confidence < 0.5;

    return results;
  }

  /**
   * Generează raport de trafic sintetic
   */
  generateReport(trafficDataArray) {
    const totalTraffic = trafficDataArray.length;
    let botTraffic = 0;
    const botReasons = {};

    for (const data of trafficDataArray) {
      const result = this.filterTrafficData(data);
      if (result.isBot) {
        botTraffic++;
        for (const reason of result.reasons) {
          botReasons[reason] = (botReasons[reason] || 0) + 1;
        }
      }
    }

    return {
      totalTraffic,
      botTraffic,
      humanTraffic: totalTraffic - botTraffic,
      botPercentage: ((botTraffic / totalTraffic) * 100).toFixed(2),
      humanPercentage: (((totalTraffic - botTraffic) / totalTraffic) * 100).toFixed(2),
      botReasons,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = TrafficFilter;
