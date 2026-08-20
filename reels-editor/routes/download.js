const express = require('express');
const path = require('path');
const fs = require('fs');

const router = express.Router();

/**
 * GET /api/downloads/:projectId - Descarcă video final
 */
router.get('/:projectId', async (req, res) => {
  try {
    const ProjectModel = require('../models/Project');
    const project = ProjectModel.getById(req.params.projectId);

    if (!project || !project.final_video_path) {
      return res.status(404).json({ error: 'Video-ul nu a fost găsit' });
    }

    if (!fs.existsSync(project.final_video_path)) {
      return res.status(404).json({ error: 'Fișierul video nu există' });
    }

    res.download(project.final_video_path, `reel-${project.id}.mp4`);
  } catch (error) {
    console.error('Eroare la download:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
