const express = require('express');
const router = express.Router();
const db = require('../config/database');
const stripeService = require('../services/stripeService');
const paypalService = require('../services/paypalService');
const { createObjectCsvWriter } = require('csv-writer');
const path = require('path');
const fs = require('fs');

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/auth/login');
}

// GET /dashboard - Main dashboard
router.get('/', isAuthenticated, async (req, res) => {
  try {
    const stats = await getDashboardStats(req.session.userId);
    const bills = await getUserBills(req.session.userId);
    
    res.render('dashboard/index', {
      user: req.session,
      stats,
      bills
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('dashboard/index', {
      user: req.session,
      stats: { total: 0, pending: 0, paid: 0, overdue: 0 },
      bills: []
    });
  }
});

// GET /bills - List all bills
router.get('/bills', isAuthenticated, async (req, res) => {
  try {
    const bills = await getUserBills(req.session.userId);
    res.render('dashboard/bills', { 
      user: req.session, 
      bills,
      filter: 'all'
    });
  } catch (error) {
    console.error('Bills error:', error);
    res.render('dashboard/bills', { user: req.session, bills: [], filter: 'all' });
  }
});

// GET /bills/add - Show add bill form
router.get('/bills/add', isAuthenticated, (req, res) => {
  res.render('dashboard/bill-form', { 
    user: req.session, 
    bill: null, 
    action: 'add',
    error: null 
  });
});

// POST /bills/add - Create new bill
router.post('/bills/add', isAuthenticated, async (req, res) => {
  const { title, amount, currency, due_date, payment_method, notes } = req.body;
  
  try {
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO bills (user_id, title, amount, currency, due_date, payment_method, notes) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.session.userId, title, parseFloat(amount), currency, due_date, payment_method, notes],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });

    res.redirect('/dashboard/bills');
  } catch (error) {
    console.error('Add bill error:', error);
    res.render('dashboard/bill-form', { 
      user: req.session, 
      bill: { title, amount, currency, due_date, payment_method, notes },
      action: 'add',
      error: 'Failed to create bill. Please try again.'
    });
  }
});

// GET /bills/:id/edit - Show edit bill form
router.get('/bills/:id/edit', isAuthenticated, async (req, res) => {
  try {
    const bill = await getBillById(req.params.id, req.session.userId);
    
    if (!bill) {
      return res.status(404).render('error', { message: 'Bill not found' });
    }
    
    res.render('dashboard/bill-form', { 
      user: req.session, 
      bill,
      action: 'edit',
      error: null 
    });
  } catch (error) {
    console.error('Edit bill error:', error);
    res.status(500).render('error', { message: 'Error loading bill' });
  }
});

// POST /bills/:id/update - Update bill
router.post('/bills/:id/update', isAuthenticated, async (req, res) => {
  const { title, amount, currency, due_date, payment_method, notes } = req.body;
  
  try {
    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE bills SET title = ?, amount = ?, currency = ?, due_date = ?, 
         payment_method = ?, notes = ?, updated_at = datetime('now') 
         WHERE id = ? AND user_id = ?`,
        [title, parseFloat(amount), currency, due_date, payment_method, notes, req.params.id, req.session.userId],
        (err) => err ? reject(err) : resolve()
      );
    });

    res.redirect('/dashboard/bills');
  } catch (error) {
    console.error('Update bill error:', error);
    res.render('dashboard/bill-form', { 
      user: req.session, 
      bill: { id: req.params.id, title, amount, currency, due_date, payment_method, notes },
      action: 'edit',
      error: 'Failed to update bill. Please try again.'
    });
  }
});

// POST /bills/:id/mark-paid - Mark bill as paid
router.post('/bills/:id/mark-paid', isAuthenticated, async (req, res) => {
  try {
    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE bills SET status = 'paid', updated_at = datetime('now') WHERE id = ? AND user_id = ?`,
        [req.params.id, req.session.userId],
        (err) => err ? reject(err) : resolve()
      );
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Mark paid error:', error);
    res.json({ success: false, error: 'Failed to mark as paid' });
  }
});

// DELETE /bills/:id - Delete bill
router.delete('/bills/:id', isAuthenticated, async (req, res) => {
  try {
    await new Promise((resolve, reject) => {
      db.run(
        `DELETE FROM bills WHERE id = ? AND user_id = ?`,
        [req.params.id, req.session.userId],
        (err) => err ? reject(err) : resolve()
      );
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Delete bill error:', error);
    res.json({ success: false, error: 'Failed to delete bill' });
  }
});

// GET /bills/:id/payment-link - Generate payment link
router.get('/bills/:id/payment-link', isAuthenticated, async (req, res) => {
  try {
    const bill = await getBillById(req.params.id, req.session.userId);
    
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    let paymentLink;

    if (bill.payment_method === 'stripe') {
      const user = await getUserById(req.session.userId);
      
      if (!user.stripe_customer_id) {
        const result = await stripeService.createCustomer(user.email, user.name);
        if (result.success) {
          await new Promise((resolve, reject) => {
            db.run(
              'UPDATE users SET stripe_customer_id = ? WHERE id = ?',
              [result.customer.id, req.session.userId],
              (err) => err ? reject(err) : resolve()
            );
          });
        }
      }

      const updatedUser = await getUserById(req.session.userId);
      paymentLink = await stripeService.createPaymentLink(
        bill.amount,
        bill.currency,
        updatedUser.stripe_customer_id,
        bill.id,
        bill.title
      );

      if (paymentLink.success) {
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE bills SET payment_link = ?, stripe_payment_intent_id = ?, updated_at = datetime(\'now\') WHERE id = ?',
            [paymentLink.url, paymentLink.sessionId, bill.id],
            (err) => err ? reject(err) : resolve()
          );
        });
      }
    } else if (bill.payment_method === 'paypal') {
      paymentLink = await paypalService.createOrder(
        bill.amount,
        bill.currency,
        bill.title,
        bill.id
      );

      if (paymentLink.success) {
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE bills SET payment_link = ?, paypal_order_id = ?, updated_at = datetime(\'now\') WHERE id = ?',
            [paymentLink.approvalUrl, paymentLink.orderId, bill.id],
            (err) => err ? reject(err) : resolve()
          );
        });
      }
    }

    if (paymentLink && paymentLink.success) {
      res.json({ success: true, url: paymentLink.url || paymentLink.approvalUrl });
    } else {
      res.json({ success: false, error: 'Failed to generate payment link' });
    }
  } catch (error) {
    console.error('Payment link error:', error);
    res.json({ success: false, error: 'Failed to generate payment link' });
  }
});

// GET /export/csv - Export bills to CSV
router.get('/export/csv', isAuthenticated, async (req, res) => {
  try {
    const bills = await getUserBills(req.session.userId);
    
    const csvFilePath = path.join(__dirname, '../temp/export_' + Date.now() + '.csv');
    
    // Ensure temp directory exists
    if (!fs.existsSync(path.join(__dirname, '../temp'))) {
      fs.mkdirSync(path.join(__dirname, '../temp'));
    }

    const csvWriter = createObjectCsvWriter({
      path: csvFilePath,
      header: [
        { id: 'id', title: 'ID' },
        { id: 'title', title: 'Title' },
        { id: 'amount', title: 'Amount' },
        { id: 'currency', title: 'Currency' },
        { id: 'due_date', title: 'Due Date' },
        { id: 'status', title: 'Status' },
        { id: 'payment_method', title: 'Payment Method' },
        { id: 'notes', title: 'Notes' }
      ]
    });

    await csvWriter.writeRecords(bills.map(bill => ({
      ...bill,
      due_date: new Date(bill.due_date).toLocaleDateString('ro-RO')
    })));

    res.download(csvFilePath, 'bills_export.csv', () => {
      // Delete file after download
      fs.unlinkSync(csvFilePath);
    });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).send('Export failed');
  }
});

// Helper functions
function getDashboardStats(userId) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paid,
        SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) as overdue,
        SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending_amount
      FROM bills 
      WHERE user_id = ?
    `;
    
    db.get(query, [userId], (err, row) => {
      if (err) reject(err);
      else resolve(row || { total: 0, pending: 0, paid: 0, overdue: 0, pending_amount: 0 });
    });
  });
}

function getUserBills(userId) {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM bills WHERE user_id = ? ORDER BY due_date DESC',
      [userId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      }
    );
  });
}

function getBillById(billId, userId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM bills WHERE id = ? AND user_id = ?',
      [billId, userId],
      (err, row) => {
        if (err) reject(err);
        else resolve(row);
      }
    );
  });
}

function getUserById(userId) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE id = ?', [userId], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

module.exports = router;
