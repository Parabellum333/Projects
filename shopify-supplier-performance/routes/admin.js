const express = require('express');
const router = express.Router();
const Shop = require('../models/Shop');
const Supplier = require('../models/Supplier');
const Order = require('../models/Order');
const Alert = require('../models/Alert');

// Middleware to get shop from session
const getShopFromSession = (req, res, next) => {
  const shopDomain = req.session.shop || req.query.shop;
  
  if (!shopDomain) {
    return res.redirect('/auth?shop=your-shop.myshopify.com');
  }
  
  const shop = Shop.findByDomain(shopDomain);
  if (!shop) {
    return res.redirect('/auth?shop=' + shopDomain);
  }
  
  req.shop = shop;
  req.shopId = shop.id;
  next();
};

// Dashboard
router.get('/dashboard', getShopFromSession, (req, res) => {
  const suppliers = Supplier.getAll(req.shopId);
  
  // Get performance metrics for each supplier
  const suppliersWithMetrics = suppliers.map(supplier => {
    const metrics = Supplier.getPerformanceMetrics(supplier.id, req.shopId);
    const score = Supplier.calculateScore(metrics);
    
    return {
      ...supplier,
      metrics: metrics || { total_orders: 0 },
      score
    };
  });
  
  // Get unread alerts
  const alerts = Alert.getAll(req.shopId, true);
  
  res.render('dashboard', {
    title: 'Dashboard - Performanță Furnizori',
    suppliers: suppliersWithMetrics,
    alerts,
    shop: req.shop
  });
});

// Suppliers management
router.get('/suppliers', getShopFromSession, (req, res) => {
  const suppliers = Supplier.getAll(req.shopId);
  res.render('suppliers/index', {
    title: 'Furnizori',
    suppliers,
    shop: req.shop
  });
});

router.post('/suppliers', getShopFromSession, (req, res) => {
  const { name, email, phone, notes } = req.body;
  
  try {
    Supplier.create(req.shopId, name, email, phone, notes);
    res.redirect('/suppliers');
  } catch (error) {
    res.status(500).send('Error creating supplier: ' + error.message);
  }
});

router.get('/suppliers/:id/edit', getShopFromSession, (req, res) => {
  const supplier = Supplier.getById(req.params.id, req.shopId);
  if (!supplier) {
    return res.status(404).send('Supplier not found');
  }
  
  res.render('suppliers/edit', {
    title: 'Editare Furnizor',
    supplier,
    shop: req.shop
  });
});

router.post('/suppliers/:id', getShopFromSession, (req, res) => {
  const { name, email, phone, notes, is_active } = req.body;
  
  try {
    Supplier.update(req.params.id, req.shopId, name, email, phone, notes, is_active);
    res.redirect('/suppliers');
  } catch (error) {
    res.status(500).send('Error updating supplier: ' + error.message);
  }
});

router.post('/suppliers/:id/delete', getShopFromSession, (req, res) => {
  try {
    Supplier.delete(req.params.id, req.shopId);
    res.redirect('/suppliers');
  } catch (error) {
    res.status(500).send('Error deleting supplier: ' + error.message);
  }
});

// Orders management
router.get('/orders', getShopFromSession, (req, res) => {
  const orders = Order.getAll(req.shopId);
  const suppliers = Supplier.getAll(req.shopId);
  
  res.render('orders/index', {
    title: 'Comenzi',
    orders,
    suppliers,
    shop: req.shop
  });
});

router.get('/orders/new', getShopFromSession, (req, res) => {
  const suppliers = Supplier.getAll(req.shopId);
  res.render('orders/new', {
    title: 'Adaugă Comandă',
    suppliers,
    shop: req.shop
  });
});

router.post('/orders', getShopFromSession, (req, res) => {
  const { supplier_id, order_number, total_price, currency, delivery_time_days, has_problems, problem_description, order_date, delivery_date } = req.body;
  
  try {
    Order.create(req.shopId, supplier_id, {
      orderNumber: order_number,
      totalPrice: parseFloat(total_price),
      currency: currency || 'USD',
      deliveryTimeDays: parseInt(delivery_time_days),
      hasProblems: has_problems === 'on',
      problemDescription: problem_description,
      orderDate: order_date ? new Date(order_date).toISOString() : new Date().toISOString(),
      deliveryDate: delivery_date ? new Date(delivery_date).toISOString() : null
    });
    res.redirect('/orders');
  } catch (error) {
    res.status(500).send('Error creating order: ' + error.message);
  }
});

router.get('/orders/:id/edit', getShopFromSession, (req, res) => {
  const order = Order.getById(req.params.id, req.shopId);
  const suppliers = Supplier.getAll(req.shopId);
  
  if (!order) {
    return res.status(404).send('Order not found');
  }
  
  res.render('orders/edit', {
    title: 'Editare Comandă',
    order,
    suppliers,
    shop: req.shop
  });
});

router.post('/orders/:id', getShopFromSession, (req, res) => {
  const { supplier_id, order_number, total_price, currency, delivery_time_days, has_problems, problem_description, order_date, delivery_date } = req.body;
  
  try {
    Order.update(req.params.id, req.shopId, {
      supplierId: supplier_id,
      orderNumber: order_number,
      totalPrice: parseFloat(total_price),
      currency: currency || 'USD',
      deliveryTimeDays: parseInt(delivery_time_days),
      hasProblems: has_problems === 'on',
      problemDescription: problem_description,
      orderDate: order_date ? new Date(order_date).toISOString() : new Date().toISOString(),
      deliveryDate: delivery_date ? new Date(delivery_date).toISOString() : null
    });
    res.redirect('/orders');
  } catch (error) {
    res.status(500).send('Error updating order: ' + error.message);
  }
});

router.post('/orders/:id/delete', getShopFromSession, (req, res) => {
  try {
    Order.delete(req.params.id, req.shopId);
    res.redirect('/orders');
  } catch (error) {
    res.status(500).send('Error deleting order: ' + error.message);
  }
});

// Compare suppliers
router.get('/compare', getShopFromSession, (req, res) => {
  const suppliers = Supplier.getAll(req.shopId);
  
  const suppliersWithMetrics = suppliers.map(supplier => {
    const metrics = Supplier.getPerformanceMetrics(supplier.id, req.shopId);
    const score = Supplier.calculateScore(metrics);
    
    return {
      ...supplier,
      metrics: metrics || { total_orders: 0 },
      score,
      problemRate: metrics && metrics.total_orders > 0 
        ? ((metrics.problematic_orders / metrics.total_orders) * 100).toFixed(1) 
        : 0
    };
  });
  
  res.render('compare', {
    title: 'Comparare Furnizori',
    suppliers: suppliersWithMetrics,
    shop: req.shop
  });
});

// Alerts
router.get('/alerts', getShopFromSession, (req, res) => {
  const alerts = Alert.getAll(req.shopId);
  res.render('alerts', {
    title: 'Alerte',
    alerts,
    shop: req.shop
  });
});

router.post('/alerts/:id/read', getShopFromSession, (req, res) => {
  try {
    Alert.markAsRead(req.params.id, req.shopId);
    res.redirect('/alerts');
  } catch (error) {
    res.status(500).send('Error marking alert as read: ' + error.message);
  }
});

router.post('/alerts/read-all', getShopFromSession, (req, res) => {
  try {
    Alert.markAllAsRead(req.shopId);
    res.redirect('/alerts');
  } catch (error) {
    res.status(500).send('Error marking all alerts as read: ' + error.message);
  }
});

// Export CSV
router.get('/export/csv', getShopFromSession, (req, res) => {
  const suppliers = Supplier.getAll(req.shopId);
  
  const suppliersWithMetrics = suppliers.map(supplier => {
    const metrics = Supplier.getPerformanceMetrics(supplier.id, req.shopId);
    const score = Supplier.calculateScore(metrics);
    const problemRate = metrics && metrics.total_orders > 0 
      ? ((metrics.problematic_orders / metrics.total_orders) * 100).toFixed(2) 
      : 0;
    
    return {
      id: supplier.id,
      name: supplier.name,
      email: supplier.email || '',
      phone: supplier.phone || '',
      total_orders: metrics?.total_orders || 0,
      avg_delivery_time: metrics?.avg_delivery_time?.toFixed(2) || 0,
      problem_rate: problemRate,
      avg_order_cost: metrics?.avg_order_cost?.toFixed(2) || 0,
      score: score
    };
  });
  
  // Generate CSV
  const headers = ['ID', 'Nume', 'Email', 'Telefon', 'Total Comenzi', 'Timp Mediu Livrare (zile)', 'Rata Probleme (%)', 'Cost Mediu Comanda', 'Scor'];
  const rows = suppliersWithMetrics.map(s => [
    s.id,
    s.name,
    s.email,
    s.phone,
    s.total_orders,
    s.avg_delivery_time,
    s.problem_rate,
    s.avg_order_cost,
    s.score
  ]);
  
  let csv = headers.join(',') + '\n';
  rows.forEach(row => {
    csv += row.map(cell => `"${cell}"`).join(',') + '\n';
  });
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="raport_furnizori.csv"');
  res.send(csv);
});

// Check performance and generate alerts
router.post('/check-performance', getShopFromSession, (req, res) => {
  const { delivery_threshold, problem_rate_threshold } = req.body;
  const deliveryThreshold = parseInt(delivery_threshold) || 14;
  const problemRateThreshold = parseInt(problem_rate_threshold) || 20;
  
  const suppliers = Supplier.getAll(req.shopId);
  let totalAlerts = 0;
  
  suppliers.forEach(supplier => {
    const metrics = Supplier.getPerformanceMetrics(supplier.id, req.shopId);
    const alerts = Alert.checkSupplierPerformance(
      req.shopId, 
      supplier.id, 
      metrics, 
      deliveryThreshold, 
      problemRateThreshold
    );
    totalAlerts += alerts.length;
  });
  
  res.json({
    success: true,
    message: `Verificare completă. ${totalAlerts} alerte generate.`,
    alertsGenerated: totalAlerts
  });
});

module.exports = router;
