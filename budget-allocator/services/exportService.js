const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const path = require('path');
const Campaign = require('../models/Campaign');

class ExportService {
  async exportToCSV(filePath = null) {
    try {
      const campaigns = Campaign.getAll();
      
      if (!campaigns || campaigns.length === 0) {
        throw new Error('No data to export');
      }

      const csvFilePath = filePath || path.join(__dirname, '../data/export_' + new Date().toISOString().split('T')[0] + '.csv');

      const csvWriter = createCsvWriter({
        path: csvFilePath,
        header: [
          { id: 'channel', title: 'CHANNEL' },
          { id: 'campaign_name', title: 'CAMPAIGN_NAME' },
          { id: 'date', title: 'DATE' },
          { id: 'spend', title: 'SPEND' },
          { id: 'impressions', title: 'IMPRESSIONS' },
          { id: 'clicks', title: 'CLICKS' },
          { id: 'conversions', title: 'CONVERSIONS' },
          { id: 'revenue', title: 'REVENUE' }
        ]
      });

      await csvWriter.writeRecords(campaigns);

      return {
        success: true,
        filePath: csvFilePath,
        recordCount: campaigns.length
      };
    } catch (error) {
      console.error('Export error:', error.message);
      throw error;
    }
  }

  getCsvData() {
    const campaigns = Campaign.getAll();
    return campaigns;
  }
}

module.exports = new ExportService();
