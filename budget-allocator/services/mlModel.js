const tf = require('@tensorflow/tfjs');
const Campaign = require('../models/Campaign');

class MLModel {
  constructor() {
    this.model = null;
    this.isTrained = false;
    this.channelStats = {};
  }

  async prepareData() {
    const campaigns = Campaign.getAll();
    
    if (campaigns.length < 10) {
      throw new Error('Insufficient data for training. Need at least 10 records.');
    }

    // Aggregate data by channel and date
    const channelData = {
      'google_ads': [],
      'meta': [],
      'tiktok': []
    };

    campaigns.forEach(campaign => {
      if (channelData[campaign.channel]) {
        channelData[campaign.channel].push({
          spend: campaign.spend,
          revenue: campaign.revenue || 0,
          conversions: campaign.conversions || 0,
          clicks: campaign.clicks || 0,
          impressions: campaign.impressions || 0
        });
      }
    });

    // Calculate channel statistics
    Object.keys(channelData).forEach(channel => {
      const data = channelData[channel];
      if (data.length > 0) {
        const totalSpend = data.reduce((sum, d) => sum + d.spend, 0);
        const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
        const totalConversions = data.reduce((sum, d) => sum + d.conversions, 0);
        
        this.channelStats[channel] = {
          totalSpend,
          totalRevenue,
          totalConversions,
          avgROAS: totalSpend > 0 ? totalRevenue / totalSpend : 0,
          avgCPA: totalConversions > 0 ? totalSpend / totalConversions : 0,
          dataPoints: data.length
        };
      } else {
        this.channelStats[channel] = {
          totalSpend: 0,
          totalRevenue: 0,
          totalConversions: 0,
          avgROAS: 0,
          avgCPA: 0,
          dataPoints: 0
        };
      }
    });

    return channelData;
  }

  async trainModel() {
    try {
      const channelData = await this.prepareData();

      // Create training data: [spend, day_of_week, is_weekend] -> revenue
      const trainingData = [];
      const labels = [];

      Object.keys(channelData).forEach(channel => {
        channelData[channel].forEach((data, index) => {
          const date = new Date();
          date.setDate(date.getDate() - (channelData[channel].length - index));
          const dayOfWeek = date.getDay();
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;

          trainingData.push([
            data.spend,
            dayOfWeek,
            isWeekend,
            data.clicks || 0,
            data.impressions ? data.clicks / data.impressions : 0 // CTR
          ]);
          labels.push(data.revenue);
        });
      });

      if (trainingData.length < 10) {
        throw new Error('Not enough data for training. Please import more historical data.');
      }

      // Convert to tensors
      const xs = tf.tensor2d(trainingData);
      const ys = tf.tensor2d(labels.map(l => [l]));

      // Create model
      this.model = tf.sequential();
      
      // Input layer
      this.model.add(tf.layers.dense({
        inputShape: [5],
        units: 32,
        activation: 'relu'
      }));

      // Hidden layer
      this.model.add(tf.layers.dense({
        units: 16,
        activation: 'relu'
      }));

      // Output layer
      this.model.add(tf.layers.dense({
        units: 1
      }));

      // Compile model
      this.model.compile({
        optimizer: tf.train.adam(0.01),
        loss: 'meanSquaredError',
        metrics: ['mae']
      });

      // Train model
      const history = await this.model.fit(xs, ys, {
        epochs: 50,
        batchSize: 8,
        validationSplit: 0.2,
        verbose: 0
      });

      // Cleanup
      xs.dispose();
      ys.dispose();

      this.isTrained = true;
      console.log('Model trained successfully. Loss:', history.history.loss[history.history.loss.length - 1]);

      return {
        success: true,
        epochs: 50,
        finalLoss: history.history.loss[history.history.loss.length - 1],
        channelStats: this.channelStats
      };
    } catch (error) {
      console.error('Training error:', error);
      throw error;
    }
  }

  predictRevenue(spend, channel = 'google_ads') {
    if (!this.isTrained || !this.model) {
      // Fallback to simple ROAS calculation
      const stats = this.channelStats[channel] || { avgROAS: 1 };
      return spend * stats.avgROAS;
    }

    const date = new Date();
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;
    const avgClicks = this.channelStats[channel]?.totalConversions || 100;
    const avgImpressions = avgClicks * 100;
    const ctr = avgClicks / avgImpressions;

    const input = tf.tensor2d([[spend, dayOfWeek, isWeekend, avgClicks, ctr]]);
    const prediction = this.model.predict(input);
    const result = prediction.dataSync()[0];
    
    input.dispose();
    prediction.dispose();

    return Math.max(0, result);
  }

  calculateOptimalAllocation(totalBudget) {
    const stats = this.channelStats;
    
    // Calculate weights based on ROAS
    let totalROAS = 0;
    const roasValues = {};
    
    Object.keys(stats).forEach(channel => {
      const roas = stats[channel].avgROAS || 0.5;
      roasValues[channel] = roas;
      totalROAS += roas;
    });

    // If no data, use equal distribution
    if (totalROAS === 0) {
      return {
        google_ads: totalBudget / 3,
        meta: totalBudget / 3,
        tiktok: totalBudget / 3,
        predicted_revenue: totalBudget * 1.5
      };
    }

    // Allocate based on ROAS performance
    const allocations = {};
    let totalPredictedRevenue = 0;

    Object.keys(roasValues).forEach(channel => {
      const weight = roasValues[channel] / totalROAS;
      const allocation = totalBudget * weight;
      allocations[channel] = allocation;
      totalPredictedRevenue += this.predictRevenue(allocation, channel);
    });

    return {
      google_ads: allocations['google_ads'] || 0,
      meta: allocations['meta'] || 0,
      tiktok: allocations['tiktok'] || 0,
      predicted_revenue: totalPredictedRevenue,
      roasValues: roasValues
    };
  }

  getModelStatus() {
    return {
      isTrained: this.isTrained,
      channelStats: this.channelStats
    };
  }
}

// Singleton instance
const mlModel = new MLModel();
module.exports = mlModel;
