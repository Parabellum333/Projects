/**
 * Rute pentru dashboard-ul admin
 * Permite configurarea produselor recomandate, titlurilor și timer-ului
 */

const express = require('express');
const axios = require('axios');
const router = express.Router();

const db = require('../models/database');

/**
 * Dashboard principal - afișează setările și statisticile
 */
router.get('/', async (req, res) => {
  try {
    const shop = req.session.shopifyShop;
    const accessToken = req.session.shopifyAccessToken;

    // Obținem configurația curentă din baza de date
    const config = db.getConfig(shop) || {
      title: 'Mulțumim pentru comandă!',
      subtitle: 'Profitați de această ofertă specială',
      timerMinutes: 5,
      products: []
    };

    // Obținem statisticile
    const stats = db.getStats(shop);

    // Obținem lista de produse de la Shopify
    const productsResponse = await axios.get(
      `https://${shop}/admin/api/2023-10/products.json?limit=50`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        }
      }
    );

    const allProducts = productsResponse.data.products || [];

    res.render('admin/dashboard', {
      title: 'Dashboard Admin',
      shop: shop,
      config: config,
      stats: stats,
      products: allProducts
    });

  } catch (error) {
    console.error('Eroare la încărcarea dashboard-ului:', error.message);
    res.status(500).send('Eroare la încărcarea datelor');
  }
});

/**
 * Salvează configurația aplicației
 */
router.post('/config', async (req, res) => {
  try {
    const shop = req.session.shopifyShop;
    const { title, subtitle, timerMinutes, productIds } = req.body;

    // Validăm input-urile
    if (!title || !subtitle || !timerMinutes) {
      return res.status(400).json({ error: 'Toate câmpurile sunt obligatorii' });
    }

    // Convertim productIds în array de numere
    const products = Array.isArray(productIds) 
      ? productIds.map(id => parseInt(id)).filter(id => !isNaN(id))
      : [];

    // Salvăm configurația în baza de date
    const config = {
      shop: shop,
      title: title,
      subtitle: subtitle,
      timerMinutes: parseInt(timerMinutes),
      products: products.slice(0, 3), // Maxim 3 produse
      updatedAt: new Date().toISOString()
    };

    db.saveConfig(config);

    res.json({ success: true, message: 'Configurația a fost salvată cu succes' });

  } catch (error) {
    console.error('Eroare la salvarea configurației:', error.message);
    res.status(500).json({ error: 'Eroare la salvarea configurației' });
  }
});

/**
 * Obține configurația curentă (API endpoint)
 */
router.get('/config', async (req, res) => {
  try {
    const shop = req.session.shopifyShop;
    const config = db.getConfig(shop) || {
      title: 'Mulțumim pentru comandă!',
      subtitle: 'Profitați de această ofertă specială',
      timerMinutes: 5,
      products: []
    };

    res.json(config);

  } catch (error) {
    console.error('Eroare la obținerea configurației:', error.message);
    res.status(500).json({ error: 'Eroare la obținerea configurației' });
  }
});

/**
 * Resetare statistici
 */
router.post('/stats/reset', async (req, res) => {
  try {
    const shop = req.session.shopifyShop;
    db.resetStats(shop);
    res.json({ success: true, message: 'Statisticile au fost resetate' });
  } catch (error) {
    console.error('Eroare la resetarea statisticilor:', error.message);
    res.status(500).json({ error: 'Eroare la resetarea statisticilor' });
  }
});

module.exports = router;
