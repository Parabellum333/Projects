const express = require('express');
const router = express.Router();
const db = require('../../database/init');
const tiktokScraper = require('../services/tiktokScraper');
const scriptGenerator = require('../services/scriptGenerator');
const audioGenerator = require('../services/audioGenerator');
const videoGenerator = require('../services/videoGenerator');
const { v4: uuidv4 } = require('uuid');

// Crează un produs video nou
router.post('/generate', async (req, res) => {
  const { productUrl } = req.body;

  if (!productUrl) {
    return res.status(400).json({ error: 'URL-ul produsului este obligatoriu' });
  }

  try {
    // Inserează înregistrarea inițială în baza de date
    const stmt = db.prepare(`
      INSERT INTO videos (product_url, status)
      VALUES (?, 'processing')
    `);
    
    const result = stmt.run(productUrl);
    const videoId = result.lastInsertRowid;

    // Procesează asincron
    this.processVideoGeneration(videoId, productUrl);

    res.json({
      success: true,
      videoId,
      message: 'Generarea videoclipului a început'
    });
  } catch (error) {
    console.error('Eroare la inițierea generării:', error);
    res.status(500).json({ error: 'Eroare la inițierea generării videoclipului' });
  }
});

// Funcție pentru procesarea generării video
async function processVideoGeneration(videoId, productUrl) {
  try {
    // Pasul 1: Extrage detaliile produsului
    console.log(`[Video ${videoId}] Se extrag detaliile produsului...`);
    const productData = await tiktokScraper.extractProductDetails(productUrl);
    
    // Actualizează baza de date cu detaliile produsului
    db.prepare(`
      UPDATE videos 
      SET product_name = ?, product_price = ?, product_description = ?, product_images = ?
      WHERE id = ?
    `).run(
      productData.name,
      productData.price,
      productData.description,
      JSON.stringify(productData.images),
      videoId
    );

    // Pasul 2: Generează scriptul
    console.log(`[Video ${videoId}] Se generează scriptul...`);
    const script = await scriptGenerator.generateScript(productData);
    
    db.prepare(`
      UPDATE videos SET script = ? WHERE id = ?
    `).run(JSON.stringify(script), videoId);

    // Pasul 3: Generează audio-ul
    console.log(`[Video ${videoId}] Se generează audio-ul...`);
    const audioFilename = `audio_${videoId}_${Date.now()}.mp3`;
    const ttsText = scriptGenerator.formatScriptForTTS(script);
    const audioResult = await audioGenerator.generateAudio(ttsText, audioFilename);
    
    db.prepare(`
      UPDATE videos SET audio_path = ? WHERE id = ?
    `).run(audioResult.path, videoId);

    // Pasul 4: Generează videoclipul
    console.log(`[Video ${videoId}] Se generează videoclipul...`);
    const videoFilename = `video_${videoId}_${Date.now()}.mp4`;
    const images = typeof productData.images === 'string' 
      ? JSON.parse(productData.images) 
      : productData.images;
    
    const videoResult = await videoGenerator.createVideoFromImages(
      images,
      audioResult.path,
      script,
      videoFilename
    );

    // Finalizează
    db.prepare(`
      UPDATE videos 
      SET video_path = ?, status = 'completed', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(videoResult.path, videoId);

    console.log(`[Video ${videoId}] Generare completă!`);
  } catch (error) {
    console.error(`[Video ${videoId}] Eroare la generare:`, error.message);
    
    db.prepare(`
      UPDATE videos 
      SET status = 'failed', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(videoId);
  }
}

// Obține toate videoclipurile
router.get('/list', (req, res) => {
  try {
    const videos = db.prepare('SELECT * FROM videos ORDER BY created_at DESC').all();
    
    res.json({
      success: true,
      videos: videos.map(v => ({
        ...v,
        product_images: v.product_images ? JSON.parse(v.product_images) : [],
        script: v.script ? JSON.parse(v.script) : null
      }))
    });
  } catch (error) {
    console.error('Eroare la preluarea listei:', error);
    res.status(500).json({ error: 'Eroare la preluarea listei de videoclipuri' });
  }
});

// Obține un videoclip specific
router.get('/:id', (req, res) => {
  try {
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
    
    if (!video) {
      return res.status(404).json({ error: 'Videoclipul nu a fost găsit' });
    }

    res.json({
      success: true,
      video: {
        ...video,
        product_images: video.product_images ? JSON.parse(video.product_images) : [],
        script: video.script ? JSON.parse(video.script) : null
      }
    });
  } catch (error) {
    console.error('Eroare la preluarea videoclipului:', error);
    res.status(500).json({ error: 'Eroare la preluarea videoclipului' });
  }
});

// Șterge un videoclip
router.delete('/:id', (req, res) => {
  try {
    const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
    
    if (!video) {
      return res.status(404).json({ error: 'Videoclipul nu a fost găsit' });
    }

    // Șterge fișierele asociate
    const fs = require('fs');
    if (video.audio_path && fs.existsSync(video.audio_path)) {
      fs.unlinkSync(video.audio_path);
    }
    if (video.video_path && fs.existsSync(video.video_path)) {
      fs.unlinkSync(video.video_path);
    }

    // Șterge din baza de date
    db.prepare('DELETE FROM videos WHERE id = ?').run(req.params.id);

    res.json({ success: true, message: 'Videoclip șters cu succes' });
  } catch (error) {
    console.error('Eroare la ștergerea videoclipului:', error);
    res.status(500).json({ error: 'Eroare la ștergerea videoclipului' });
  }
});

module.exports = router;
