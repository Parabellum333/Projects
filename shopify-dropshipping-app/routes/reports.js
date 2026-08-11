const express = require('express');
const router = express.Router();

module.exports = function(db, authMiddleware) {
  // Reports dashboard
  router.get('/', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    const shop = req.shop;
    
    // Get date range from query params or default to last 30 days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    
    const startDateStr = req.query.start_date || startDate.toISOString().split('T')[0];
    const endDateStr = req.query.end_date || endDate.toISOString().split('T')[0];

    // Calculate report data
    const reportData = getReportData(db, shop.id, startDateStr, endDateStr);
    
    res.render('dashboard/reports', {
      shop,
      report: reportData,
      startDate: startDateStr,
      endDate: endDateStr
    });
  });

  // Get monthly summary
  router.get('/monthly', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    const shop = req.shop;
    const year = parseInt(req.query.year) || new Date().getFullYear();
    
    const monthlyData = [];
    
    for (let month = 1; month <= 12; month++) {
      const monthStart = new Date(year, month - 1, 1).toISOString().split('T')[0];
      const monthEnd = new Date(year, month, 0).toISOString().split('T')[0];
      
      const data = getReportData(db, shop.id, monthStart, monthEnd);
      monthlyData.push({
        month: new Date(year, month - 1).toLocaleString('default', { month: 'long' }),
        ...data
      });
    }
    
    res.json({ success: true, data: monthlyData });
  });

  // Export report as CSV
  router.get('/export', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    const shop = req.shop;
    const startDate = req.query.start_date;
    const endDate = req.query.end_date;
    
    const reportData = getReportData(db, shop.id, startDate, endDate);
    
    // Generate CSV
    let csv = 'Metric,Value\n';
    csv += `Total Orders,${reportData.totalOrders}\n`;
    csv += `Total Revenue,${reportData.totalRevenue}\n`;
    csv += `Total Profit,${reportData.totalProfit}\n`;
    csv += `Products Imported,${reportData.productsImported}\n`;
    csv += `Orders Fulfilled,${reportData.ordersFulfilled}\n`;
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=report_${startDate}_${endDate}.csv`);
    res.send(csv);
  });

  return router;
};

// Helper function to calculate report data
function getReportData(db, shopId, startDate, endDate) {
  // Get products count
  const productsCount = db.db.prepare(`
    SELECT COUNT(*) as count FROM products WHERE shop_id = ?
  `).get(shopId).count;

  // Get import history in date range
  const imports = db.db.prepare(`
    SELECT COUNT(*) as count FROM import_history 
    WHERE shop_id = ? AND DATE(created_at) BETWEEN ? AND ?
  `).get(shopId, startDate, endDate);

  // Calculate revenue from import history (simplified - in real app would sync with Shopify orders)
  const revenueData = db.db.prepare(`
    SELECT 
      COUNT(CASE WHEN action = 'order_fulfilled' THEN 1 END) as fulfilled_orders,
      COUNT(CASE WHEN action = 'import' THEN 1 END) as imports_count
    FROM import_history
    WHERE shop_id = ? AND DATE(created_at) BETWEEN ? AND ?
  `).get(shopId, startDate, endDate);

  // Calculate estimated profit (based on markup settings)
  const products = db.db.prepare(`
    SELECT price, compare_price FROM products 
    WHERE shop_id = ? AND status = 'active'
  `).all(shopId);

  let totalProfit = 0;
  products.forEach(p => {
    if (p.compare_price && p.price) {
      totalProfit += (p.compare_price - p.price);
    }
  });

  // Get activity breakdown
  const activityBreakdown = db.db.prepare(`
    SELECT action, status, COUNT(*) as count
    FROM import_history
    WHERE shop_id = ? AND DATE(created_at) BETWEEN ? AND ?
    GROUP BY action, status
  `).all(shopId, startDate, endDate);

  return {
    totalOrders: revenueData.fulfilled_orders || 0,
    totalRevenue: 0, // Would need actual order data from Shopify
    totalProfit: totalProfit,
    productsImported: imports.count || 0,
    ordersFulfilled: revenueData.fulfilled_orders || 0,
    importsCount: revenueData.imports_count || 0,
    activityBreakdown
  };
}
