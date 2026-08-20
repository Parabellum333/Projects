const express = require('express');
const router = express.Router();
const ProjectModel = require('../models/Project');
const MusicModel = require('../models/Music');

/**
 * GET /api/dashboard - Dashboard cu statistici și istoric
 */
router.get('/', async (req, res) => {
  try {
    const projects = ProjectModel.getAll();
    
    // Statistici
    const stats = {
      totalProjects: projects.length,
      completedProjects: projects.filter(p => p.status === 'completed').length,
      pendingProjects: projects.filter(p => ['pending', 'uploaded', 'processing'].includes(p.status)).length,
      failedProjects: projects.filter(p => p.status === 'failed').length
    };

    // Proiecte recente
    const recentProjects = projects.slice(0, 10).map(project => ({
      id: project.id,
      title: project.title,
      status: project.status,
      createdAt: project.created_at,
      finalVideoPath: project.final_video_path
    }));

    res.json({
      success: true,
      data: {
        stats,
        recentProjects
      }
    });
  } catch (error) {
    console.error('Eroare la dashboard:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/projects - Lista toate proiectele
 */
router.get('/projects', async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    
    let projects = ProjectModel.getAll();
    
    // Filtrează după status dacă este specificat
    if (status) {
      projects = projects.filter(p => p.status === status);
    }
    
    // Paginare
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedProjects = projects.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: {
        projects: paginatedProjects,
        total: projects.length,
        page: parseInt(page),
        totalPages: Math.ceil(projects.length / limit)
      }
    });
  } catch (error) {
    console.error('Eroare la preluarea proiectelor:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/projects/:id - Detalii proiect
 */
router.get('/projects/:id', async (req, res) => {
  try {
    const project = ProjectModel.getById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Proiectul nu a fost găsit' });
    }

    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    console.error('Eroare la preluarea proiectului:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/projects/:id - Șterge proiect
 */
router.delete('/projects/:id', async (req, res) => {
  try {
    const project = ProjectModel.getById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Proiectul nu a fost găsit' });
    }

    // Șterge fișierele asociate
    const fs = require('fs');
    const path = require('path');
    
    const filesToDelete = [
      project.original_video_path,
      project.trimmed_video_path,
      project.final_video_path,
      path.join(__dirname, '..', 'uploads', 'videos', `${req.params.id}.srt`)
    ];

    filesToDelete.forEach(filePath => {
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });

    // Șterge din baza de date
    ProjectModel.delete(req.params.id);

    res.json({
      success: true,
      message: 'Proiect șters cu succes'
    });
  } catch (error) {
    console.error('Eroare la ștergerea proiectului:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/music - Biblioteca de muzică
 */
router.get('/music', async (req, res) => {
  try {
    const { genre, popular } = req.query;
    
    let music;
    if (popular === 'true') {
      music = MusicModel.getPopular();
    } else if (genre) {
      const db = require('../database/init');
      const stmt = db.prepare('SELECT * FROM music_library WHERE genre = ? AND is_popular = 1');
      music = stmt.all(genre);
    } else {
      music = MusicModel.getAll();
    }

    res.json({
      success: true,
      data: music
    });
  } catch (error) {
    console.error('Eroare la preluarea muzicii:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/music - Adaugă muzică nouă în bibliotecă
 */
router.post('/music', async (req, res) => {
  try {
    const { title, artist, file_path, duration, genre } = req.body;
    
    if (!title || !file_path) {
      return res.status(400).json({ error: 'Titlul și calea fișierului sunt obligatorii' });
    }

    MusicModel.add({
      title,
      artist: artist || 'Unknown',
      file_path,
      duration: duration || 0,
      genre: genre || 'Other',
      is_popular: 1
    });

    res.json({
      success: true,
      message: 'Muzică adăugată în bibliotecă'
    });
  } catch (error) {
    console.error('Eroare la adăugarea muzicii:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
