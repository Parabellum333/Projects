const express = require('express');
const router = express.Router();
const tiktokService = require('../services/tiktokService');
const amazonService = require('../services/amazonService');
const ebayService = require('../services/eBayService');
const etsyService = require('../services/etsyService');
const shopifyService = require('../services/shopifyService');
const Order = require('../models/Order');
const config = require('../config');

// Shopify OAuth
router.get('/shopify', (req, res) => {
  const authUrl = shopifyService.getAuthUrl();
  res.redirect(authUrl);
});

router.get('/shopify/callback', async (req, res) => {
  try {
    const { code, shop } = req.query;
    await shopifyService.getAccessToken(code, shop);
    res.redirect('/admin?connected=shopify');
  } catch (error) {
    console.error('Shopify OAuth error:', error);
    res.redirect('/admin?error=shopify_auth_failed');
  }
});

// TikTok OAuth
router.get('/tiktok', (req, res) => {
  const authUrl = `https://auth.tiktok.com/oauth/authorize?client_key=${config.tiktok.appKey}&scope=user.info.basic,order.read,order.write&response_type=code&redirect_uri=${encodeURIComponent(`${config.app.url}/auth/tiktok/callback`)}`;
  res.redirect(authUrl);
});

router.get('/tiktok/callback', async (req, res) => {
  try {
    const { code } = req.query;
    await tiktokService.getAccessToken(code);
    res.redirect('/admin?connected=tiktok');
  } catch (error) {
    console.error('TikTok OAuth error:', error);
    res.redirect('/admin?error=tiktok_auth_failed');
  }
});

// Amazon OAuth
router.get('/amazon', (req, res) => {
  const authUrl = `https://login.amazon.com/authorize?application_id=${config.amazon.clientId}&scope=profile&response_type=code&redirect_uri=${encodeURIComponent(`${config.app.url}/auth/amazon/callback`)}`;
  res.redirect(authUrl);
});

router.get('/amazon/callback', async (req, res) => {
  try {
    const { code } = req.query;
    await amazonService.getAccessToken(code);
    res.redirect('/admin?connected=amazon');
  } catch (error) {
    console.error('Amazon OAuth error:', error);
    res.redirect('/admin?error=amazon_auth_failed');
  }
});

// eBay OAuth
router.get('/ebay', (req, res) => {
  const authUrl = ebayService.getAuthUrl();
  res.redirect(authUrl);
});

router.get('/ebay/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    await ebayService.getAccessToken(code);
    res.redirect('/admin?connected=ebay');
  } catch (error) {
    console.error('eBay OAuth error:', error);
    res.redirect('/admin?error=ebay_auth_failed');
  }
});

// Etsy OAuth
router.get('/etsy', (req, res) => {
  const authUrl = etsyService.getAuthUrl();
  res.redirect(authUrl);
});

router.get('/etsy/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    await etsyService.getAccessToken(code);
    res.redirect('/admin?connected=etsy');
  } catch (error) {
    console.error('Etsy OAuth error:', error);
    res.redirect('/admin?error=etsy_auth_failed');
  }
});

module.exports = router;
