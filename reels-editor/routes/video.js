const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const ProjectModel = require('../models/Project');
const VideoService = require('../services/videoService');
const SubtitleService = require('../services/subtitleService');

// Configurare multer pentru upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads', 'videos');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limită
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|avi|mov|mkv|webm/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      cb(null, true);
    } else {
      cb(new Error('Format video neacceptat. Formate acceptate: mp4, avi, mov, mkv, webm'));
    }
  }
});

/**
 * POST /api/upload - Upload video
 */
router.post('/upload', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Niciun fișier video încărcat' });
    }

    const projectId = uuidv4();
    const project = {
      id: projectId,
      title: req.body.title || req.file.originalname,
      original_video_path: req.file.path
    };

    // Salvare în baza de date
    ProjectModel.create(project);

    // Obține informații despre video
    const videoInfo = await VideoService.getVideoInfo(req.file.path);

    res.json({
      success: true,
      message: 'Video încărcat cu succes',
      data: {
        projectId,
        filename: req.file.filename,
        path: req.file.path,
        videoInfo
      }
    });
  } catch (error) {
    console.error('Eroare la upload:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/trim/:projectId - Taie video la 15 secunde
 */
router.post('/trim/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { duration = 15 } = req.body;

    const project = ProjectModel.getById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Proiectul nu a fost găsit' });
    }

    const outputPath = path.join(
      __dirname,
      '..',
      'uploads',
      'videos',
      `trimmed-${projectId}.mp4`
    );

    // Taie video
    await VideoService.trimVideo(project.original_video_path, outputPath, duration);

    // Actualizează proiectul
    ProjectModel.update(projectId, {
      trimmed_video_path: outputPath,
      status: 'trimmed'
    });

    res.json({
      success: true,
      message: 'Video tăiat cu succes',
      data: {
        path: outputPath,
        duration
      }
    });
  } catch (error) {
    console.error('Eroare la trim:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/subtitles/:projectId - Generează subtitrări automate
 */
router.post('/subtitles/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { translateTo } = req.body;

    const project = ProjectModel.getById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Proiectul nu a fost găsit' });
    }

    const videoPath = project.trimmed_video_path || project.original_video_path;
    const srtPath = path.join(
      __dirname,
      '..',
      'uploads',
      'videos',
      `${projectId}.srt`
    );

    // Generează subtitrări
    const subtitleService = new SubtitleService();
    const result = await subtitleService.generateSubtitles(videoPath, srtPath);

    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    // Traducere opțională
    if (translateTo) {
      await subtitleService.translateSubtitles(srtPath, translateTo);
    }

    // Actualizează proiectul
    ProjectModel.update(projectId, {
      subtitles: JSON.stringify(result.subtitles),
      status: 'subtitled'
    });

    res.json({
      success: true,
      message: 'Subtitrări generate cu succes',
      data: {
        srtPath,
        subtitles: result.subtitles
      }
    });
  } catch (error) {
    console.error('Eroare la generarea subtitrărilor:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/filters/:projectId - Aplică filtre și efecte
 */
router.post('/filters/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { filters = [] } = req.body;

    const project = ProjectModel.getById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Proiectul nu a fost găsit' });
    }

    const inputPath = project.trimmed_video_path || project.original_video_path;
    const outputPath = path.join(
      __dirname,
      '..',
      'uploads',
      'videos',
      `filtered-${projectId}.mp4`
    );

    // Aplică filtre
    await VideoService.applyFilters(inputPath, outputPath, filters);

    // Actualizează proiectul
    ProjectModel.update(projectId, {
      filters: JSON.stringify(filters),
      status: 'filtered'
    });

    res.json({
      success: true,
      message: 'Filtre aplicate cu succes',
      data: {
        path: outputPath
      }
    });
  } catch (error) {
    console.error('Eroare la aplicarea filtrelor:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/music/:projectId - Adaugă muzică
 */
router.post('/music/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { musicId, volume = 0.3 } = req.body;

    const project = ProjectModel.getById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Proiectul nu a fost găsit' });
    }

    const MusicModel = require('../models/Music');
    const music = MusicModel.getById(musicId);
    
    if (!music) {
      return res.status(404).json({ error: 'Muzica nu a fost găsită' });
    }

    const inputPath = project.trimmed_video_path || project.original_video_path;
    const outputPath = path.join(
      __dirname,
      '..',
      'uploads',
      'videos',
      `with-music-${projectId}.mp4`
    );

    // Construiește calea completă către fișierul audio
    const musicPath = path.join(__dirname, '..', 'uploads', 'audio', music.file_path.replace('/audio/', ''));

    // Adaugă muzică
    await VideoService.addMusic(inputPath, musicPath, outputPath, volume);

    // Actualizează proiectul
    ProjectModel.update(projectId, {
      music_path: musicPath,
      status: 'music_added'
    });

    res.json({
      success: true,
      message: 'Muzică adăugată cu succes',
      data: {
        path: outputPath,
        music: music
      }
    });
  } catch (error) {
    console.error('Eroare la adăugarea muzicii:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/export/:projectId - Export video final
 */
router.post('/export/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { formatForReels = true } = req.body;

    const project = ProjectModel.getById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Proiectul nu a fost găsit' });
    }

    let inputPath = project.trimmed_video_path || project.original_video_path;
    
    // Dacă există versiune cu muzică, folosește-o
    if (project.status.includes('music')) {
      inputPath = path.join(
        __dirname,
        '..',
        'uploads',
        'videos',
        `with-music-${projectId}.mp4`
      );
    }

    const outputPath = path.join(
      __dirname,
      '..',
      'uploads',
      'exports',
      `final-${projectId}.mp4`
    );

    // Formatează pentru Reels dacă este necesar
    if (formatForReels) {
      await VideoService.formatForReels(inputPath, outputPath);
    } else {
      // Doar copiază fișierul
      const fs = require('fs');
      fs.copyFileSync(inputPath, outputPath);
    }

    // Adaugă subtitrări dacă există
    if (project.subtitles) {
      const srtPath = path.join(__dirname, '..', 'uploads', 'videos', `${projectId}.srt`);
      if (fs.existsSync(srtPath)) {
        const finalWithSubtitles = path.join(
          __dirname,
          '..',
          'uploads',
          'exports',
          `final-subs-${projectId}.mp4`
        );
        await VideoService.addSubtitles(outputPath, srtPath, finalWithSubtitles);
        fs.renameSync(finalWithSubtitles, outputPath);
      }
    }

    // Actualizează proiectul
    ProjectModel.update(projectId, {
      final_video_path: outputPath,
      status: 'completed'
    });

    res.json({
      success: true,
      message: 'Video exportat cu succes',
      data: {
        path: outputPath,
        downloadUrl: `/downloads/${projectId}`
      }
    });
  } catch (error) {
    console.error('Eroare la export:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
