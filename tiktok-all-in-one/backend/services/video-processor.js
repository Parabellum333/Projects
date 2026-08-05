const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs').promises;
const config = require('../config');
const db = require('../models/database');

class VideoProcessorService {
  constructor() {
    ffmpeg.setFfmpegPath(config.ffmpeg.path);
  }

  async processVideo(project) {
    const database = db.getDb();
    
    try {
      // Get video duration
      const duration = await this.getVideoDuration(project.original_video_path);
      const clipDuration = project.clip_duration || 60;
      const clipsCount = Math.floor(duration / clipDuration);
      
      database.prepare('UPDATE video_projects SET clips_generated = ?, progress = 10 WHERE id = ?')
        .run(clipsCount, project.id);
      
      // Generate clips
      for (let i = 0; i < clipsCount; i++) {
        const startTime = i * clipDuration;
        await this.generateClip(project, i, startTime, clipDuration);
        
        const progress = 10 + ((i + 1) / clipsCount) * 80;
        database.prepare('UPDATE video_projects SET progress = ? WHERE id = ?')
          .run(progress, project.id);
      }
      
      // Generate subtitles if enabled
      if (project.subtitles_enabled) {
        await this.generateSubtitles(project);
      }
      
      database.prepare(`
        UPDATE video_projects 
        SET status = 'completed', progress = 100, completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(project.id);
      
      console.log(`Project ${project.id} completed successfully`);
    } catch (error) {
      console.error('Video processing error:', error);
      database.prepare('UPDATE video_projects SET status = "failed", error_message = ? WHERE id = ?')
        .run(error.message, project.id);
    }
  }

  async getVideoDuration(videoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) reject(err);
        else resolve(metadata.format.duration);
      });
    });
  }

  async generateClip(project, index, startTime, duration) {
    const outputDir = 'backend/uploads/clips';
    await fs.mkdir(outputDir, { recursive: true });
    
    const outputPath = path.join(outputDir, `clip-${project.id}-${index}.mp4`);
    const thumbnailPath = path.join(outputDir, `thumb-${project.id}-${index}.jpg`);
    
    return new Promise((resolve, reject) => {
      ffmpeg(project.original_video_path)
        .setStartTime(startTime)
        .setDuration(duration)
        .output(outputPath)
        .on('end', async () => {
          // Generate thumbnail
          await this.generateThumbnail(project.original_video_path, startTime, thumbnailPath);
          
          // Save to database
          const database = db.getDb();
          database.prepare(`
            INSERT INTO video_clips (
              project_id, clip_path, subtitle_path, start_time, 
              end_time, duration, thumbnail_path
            ) VALUES (?, ?, NULL, ?, ?, ?, ?)
          `).run(
            project.id,
            outputPath,
            startTime,
            startTime + duration,
            duration,
            thumbnailPath
          );
          
          resolve();
        })
        .on('error', reject)
        .run();
    });
  }

  async generateThumbnail(videoPath, time, outputPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .setStartTime(time)
        .outputOptions(['-vframes 1'])
        .output(outputPath)
        .on('end', resolve)
        .on('error', reject)
        .run();
    });
  }

  async generateSubtitles(project) {
    // In production, this would use OpenAI Whisper or similar
    // For now, we'll create placeholder subtitle files
    const database = db.getDb();
    const clips = database.prepare('SELECT * FROM video_clips WHERE project_id = ?').all(project.id);
    
    for (const clip of clips) {
      const subtitlePath = clip.clip_path.replace('.mp4', '.srt');
      await fs.writeFile(subtitlePath, this.generatePlaceholderSRT(clip.duration));
      
      database.prepare('UPDATE video_clips SET subtitle_path = ? WHERE id = ?')
        .run(subtitlePath, clip.id);
    }
  }

  generatePlaceholderSRT(duration) {
    return `1
00:00:00,000 --> 00:00:${Math.floor(duration).toString().padStart(2, '0')},000
[Subtitrări generate automat]
`;
  }
}

module.exports = new VideoProcessorService();
