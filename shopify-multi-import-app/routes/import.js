const express = require('express');
const router = express.Router();
const { requireAuth } = require('./index');
const ScraperService = require('../services/ScraperService');
const Product = require('../models/Product');
const ImportLog = require('../models/ImportLog');
const ShopifyService = require('../services/ShopifyService');

const scraperService = new ScraperService();

// Middleware to ensure auth
router.use(requireAuth);

// Scrape product from URL
router.post('/scrape', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ 
        success: false, 
        error: 'URL is required' 
      });
    }

    const result = await scraperService.scrapeProduct(url);

    if (!result.success) {
      return res.status(400).json(result);
    }

    // Save to database
    const productId = Product.create({
      shop_id: req.shop.id,
      source_platform: result.platform,
      source_url: result.data.url,
      title: result.data.title,
      description: result.data.description,
      vendor: result.data.vendor,
      product_type: result.data.productType,
      status: 'draft',
    });

    // Save images
    if (result.data.images && result.data.images.length > 0) {
      result.data.images.forEach((imgUrl, index) => {
        Product.addImage(productId, imgUrl, index);
      });
    }

    // Save variants
    if (result.data.variants && result.data.variants.length > 0) {
      result.data.variants.forEach(variant => {
        Product.addVariant(productId, variant);
      });
    }

    // Log import
    ImportLog.create({
      shop_id: req.shop.id,
      product_id: productId,
      action: 'scrape',
      status: 'success',
      message: `Product scraped from ${result.platform}`,
    });

    // Get full product data with images and variants
    const product = Product.findById(productId);
    const images = Product.getImages(productId);
    const variants = Product.getVariants(productId);

    res.json({
      success: true,
      data: {
        ...product,
        images,
        variants,
      },
    });
  } catch (error) {
    console.error('Scrape error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Bulk scrape products
router.post('/scrape-bulk', async (req, res) => {
  try {
    const { urls } = req.body;

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'URLs array is required' 
      });
    }

    const results = await scraperService.scrapeMultipleUrls(urls);
    
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    // Save successful products
    const productsToSave = [];
    for (const result of successful) {
      const productId = Product.create({
        shop_id: req.shop.id,
        source_platform: result.platform,
        source_url: result.data.url,
        title: result.data.title,
        description: result.data.description,
        vendor: result.data.vendor,
        product_type: result.data.productType,
        status: 'draft',
      });

      // Save images
      if (result.data.images) {
        result.data.images.forEach((imgUrl, index) => {
          Product.addImage(productId, imgUrl, index);
        });
      }

      // Save variants
      if (result.data.variants) {
        result.data.variants.forEach(variant => {
          Product.addVariant(productId, variant);
        });
      }

      productsToSave.push({ productId, result });
    }

    // Log imports
    productsToSave.forEach(({ productId, result }) => {
      ImportLog.create({
        shop_id: req.shop.id,
        product_id: productId,
        action: 'bulk_scrape',
        status: 'success',
        message: `Product scraped from ${result.platform}`,
      });
    });

    res.json({
      success: true,
      total: urls.length,
      successful: successful.length,
      failed: failed.length,
      products: productsToSave.map(p => ({
        id: p.productId,
        url: p.result.url,
        platform: p.result.platform,
      })),
    });
  } catch (error) {
    console.error('Bulk scrape error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Update product details
router.put('/product/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, price, markup, tags, productType } = req.body;

    const product = Product.findById(id);
    
    if (!product || product.shop_id !== req.shop.id) {
      return res.status(404).json({ 
        success: false, 
        error: 'Product not found' 
      });
    }

    const updateData = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (tags) updateData.tags = tags;
    if (productType) updateData.product_type = productType;

    Product.update(id, updateData);

    // Update variant prices if markup provided
    if (markup) {
      const variants = Product.getVariants(id);
      variants.forEach(variant => {
        const newPrice = variant.price * (1 + parseFloat(markup) / 100);
        Product.addVariant(id, {
          ...variant,
          price: parseFloat(newPrice.toFixed(2)),
        });
      });
    }

    res.json({
      success: true,
      message: 'Product updated successfully',
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Publish product to Shopify
router.post('/product/:id/publish', async (req, res) => {
  try {
    const { id } = req.params;
    const { selectedImages, selectedVariants } = req.body;

    const product = Product.findById(id);
    
    if (!product || product.shop_id !== req.shop.id) {
      return res.status(404).json({ 
        success: false, 
        error: 'Product not found' 
      });
    }

    const shopifyService = new ShopifyService(req.shop.access_token, req.shop.shop_domain);

    // Prepare product data for Shopify
    const images = selectedImages || Product.getImages(id);
    const variants = selectedVariants || Product.getVariants(id);

    const shopifyProductData = {
      title: product.title,
      description: product.description,
      vendor: product.vendor,
      productType: product.product_type,
      tags: product.tags,
      status: 'active',
      images: images.filter(img => img.selected).map(img => img.url),
      variants: variants.filter(v => v.selected).map(v => ({
        title: v.title,
        option1: v.option1,
        option2: v.option2,
        option3: v.option3,
        sku: v.sku,
        price: v.price,
        compare_at_price: v.compare_at_price,
        weight: v.weight,
        weight_unit: v.weight_unit,
      })),
    };

    const result = await shopifyService.createProduct(shopifyProductData);

    if (!result.success) {
      ImportLog.create({
        shop_id: req.shop.id,
        product_id: id,
        action: 'publish',
        status: 'failed',
        message: result.error,
      });

      return res.status(400).json({ 
        success: false, 
        error: result.error 
      });
    }

    // Update local product with Shopify ID
    Product.update(id, { 
      shopify_product_id: result.shopifyProductId,
      status: 'active'
    });

    // Log successful import
    ImportLog.create({
      shop_id: req.shop.id,
      product_id: id,
      action: 'publish',
      status: 'success',
      message: 'Product published to Shopify',
      shopify_product_id: result.shopifyProductId,
    });

    res.json({
      success: true,
      message: 'Product published successfully',
      shopifyProductId: result.shopifyProductId,
    });
  } catch (error) {
    console.error('Publish product error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;
