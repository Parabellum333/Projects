const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const ScriptTag = require('../models/ScriptTag');

async function getOfflineSession(shopDomain) {
  const shop = Shop.findByDomain(shopDomain);
  if (!shop) {
    throw new Error('Shop not found');
  }

  const session = await shopify.session.offline({
    shop: shopDomain,
    accessToken: shop.access_token,
  });

  return session;
}

async function getOnlineSession(shopDomain, accessToken) {
  const session = await shopify.session.online({
    shop: shopDomain,
    accessToken,
  });

  return session;
}

async function createScriptTag(session, src, event = 'onload') {
  const response = await shopify.rest.ScriptTag.create({
    session,
    src,
    event,
    display_scope: 'online_store',
  });

  return response;
}

async function getScriptTags(session) {
  const response = await shopify.rest.ScriptTag.all({
    session,
  });

  return response;
}

async function deleteScriptTag(session, scriptTagId) {
  await shopify.rest.ScriptTag.delete({
    session,
    id: scriptTagId,
  });
}

async function installScriptTagForShop(shopDomain) {
  try {
    const session = await getOfflineSession(shopDomain);
    const appUrl = process.env.APP_URL;
    const widgetSrc = `${appUrl}/public/js/widget.js`;

    // Check if script tag already exists
    const existingTags = await getScriptTags(session);
    const existingTag = existingTags.find(tag => tag.src === widgetSrc);

    if (existingTag) {
      console.log(`Script tag already exists for ${shopDomain}`);
      return existingTag;
    }

    // Create new script tag
    const newTag = await createScriptTag(session, widgetSrc, 'onload');
    
    // Save to database
    const shop = Shop.findByDomain(shopDomain);
    ScriptTag.create(shop.id, {
      scriptTagId: newTag.id,
      src: widgetSrc,
      event: 'onload',
    });

    console.log(`Script tag installed for ${shopDomain}: ${newTag.id}`);
    return newTag;
  } catch (error) {
    console.error('Error installing script tag:', error.message);
    throw error;
  }
}

async function uninstallScriptTagForShop(shopDomain) {
  try {
    const session = await getOfflineSession(shopDomain);
    const shop = Shop.findByDomain(shopDomain);
    
    // Get all script tags from database
    const dbTags = ScriptTag.findByShopId(shop.id);
    
    // Delete from Shopify
    for (const dbTag of dbTags) {
      if (dbTag.script_tag_id) {
        try {
          await deleteScriptTag(session, dbTag.script_tag_id);
        } catch (error) {
          console.error(`Error deleting script tag ${dbTag.script_tag_id}:`, error.message);
        }
      }
    }
    
    // Delete from database
    ScriptTag.deleteAllByShopId(shop.id);
    
    console.log(`Script tags uninstalled for ${shopDomain}`);
  } catch (error) {
    console.error('Error uninstalling script tags:', error.message);
  }
}

async function getProducts(session) {
  const response = await shopify.rest.Product.all({
    session,
    limit: 250,
  });

  return response;
}

async function getProduct(session, productId) {
  const response = await shopify.rest.Product.find({
    session,
    id: productId,
  });

  return response;
}

module.exports = {
  getOfflineSession,
  getOnlineSession,
  createScriptTag,
  getScriptTags,
  deleteScriptTag,
  installScriptTagForShop,
  uninstallScriptTagForShop,
  getProducts,
  getProduct,
};
