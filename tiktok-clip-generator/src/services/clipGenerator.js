const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const ytdl = require('ytdl-core');

const videoProcessor = require('./videoProcessor');
const whisperService = require('./whisperService');
const ClipModel = require('../models/clip');
const VideoModel = require('../models/video');

class ClipGeneratorService {
  constructor() {
    this.tempDir = path.join(__dirname, '../../temp');
    this.outputDir = path.join(__dirname, '../../output');
    this.uploadsDir = path.join(__dirname, '../../uploads');
    
    // Ensure directories exist
    [this.tempDir, this.outputDir, this.uploadsDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Download video from YouTube
   */
  async downloadYouTubeVideo(url, title) {
    const videoId = uuidv4();
    const outputPath = path.join(this.uploadsDir, `${videoId}.mp4`);

    return new Promise((resolve, reject) => {
      const stream = ytdl(url, { quality: 'highestvideo' });
      const file = fs.createWriteStream(outputPath);

      stream.pipe(file);

      file.on('finish', () => {
        file.close();
        resolve({ videoId, path: outputPath });
      });

      stream.on('error', (err) => {
        fs.unlink(outputPath, () => reject(err));
      });

      file.on('error', (err) => {
        fs.unlink(outputPath, () => reject(err));
      });
    });
  }

  /**
   * Process uploaded video file
   */
  async processUploadedFile(filePath, originalName) {
    const videoId = uuidv4();
    const extension = path.extname(filePath);
    const newPath = path.join(this.uploadsDir, `${videoId}${extension}`);

    // Move file to uploads directory with new name
    fs.renameSync(filePath, newPath);

    return { videoId, path: newPath };
  }

  /**
   * Generate clips from a video
   */
  async generateClips(videoId, options = {}) {
    const {
      clipCount = 5,
      minDuration = 15,
      maxDuration = 60,
      addMusic = true,
      musicTrack = null,
      effects = [],
      transition = 'fade'
    } = options;

    const video = VideoModel.findById(videoId);
    if (!video) {
      throw new Error('Video not found');
    }

    // Update video status
    VideoModel.updateStatus(videoId, 'processing');

    try {
      // Step 1: Generate captions using Whisper
      console.log(`📝 Generating captions for video ${videoId}...`);
      const captionData = await whisperService.generateCaptions(
        video.file_path,
        this.tempDir
      );

      // Step 2: Identify interesting segments
      console.log(`🎯 Identifying interesting segments...`);
      const segments = whisperService.identifyInterestingSegments(
        captionData.captions,
        { minDuration, maxDuration, clipCount }
      );

      if (segments.length === 0) {
        throw new Error('No interesting segments found in video');
      }

      console.log(`✨ Found ${segments.length} interesting segments`);

      // Step 3: Generate clips for each segment
      const generatedClips = [];
      
      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        console.log(`🎬 Processing clip ${i + 1}/${segments.length}...`);

        const clipId = `${videoId}_clip_${i + 1}`;
        const tempClipPath = path.join(this.tempDir, `${clipId}_temp.mp4`);
        const finalClipPath = path.join(this.outputDir, `${clipId}.mp4`);
        const thumbnailPath = path.join(this.outputDir, `${clipId}_thumb.jpg`);
        const srtPath = path.join(this.tempDir, `${clipId}.srt`);
        const assPath = path.join(this.tempDir, `${clipId}.ass`);

        try {
          // Extract clip
          await videoProcessor.extractClip(
            video.file_path,
            tempClipPath,
            segment.startTime,
            segment.duration
          );

          // Generate subtitles for this clip
          const clipCaptions = captionData.captions.filter(
            c => c.start >= segment.startTime && c.end <= segment.endTime
          );

          // Adjust caption timing relative to clip start
          const adjustedCaptions = clipCaptions.map(c => ({
            ...c,
            start: c.start - segment.startTime,
            end: c.end - segment.startTime
          }));

          // Generate ASS subtitle file
          whisperService.generateASS(adjustedCaptions, assPath);

          // Add subtitles to clip
          const subtitledClipPath = path.join(this.tempDir, `${clipId}_subtitled.mp4`);
          await videoProcessor.addSubtitles(tempClipPath, subtitledClipPath, assPath);

          // Apply effects if specified
          let processedClipPath = subtitledClipPath;
          if (effects && effects.length > 0) {
            processedClipPath = path.join(this.tempDir, `${clipId}_effects.mp4`);
            await videoProcessor.applyEffects(subtitledClipPath, processedClipPath, effects);
          }

          // Add background music if requested
          if (addMusic && musicTrack) {
            const musicPath = path.join(__dirname, '../../music_library', musicTrack);
            if (fs.existsSync(musicPath)) {
              const musicClipPath = path.join(this.tempDir, `${clipId}_music.mp4`);
              await videoProcessor.addBackgroundMusic(
                processedClipPath,
                musicPath,
                musicClipPath,
                { musicVolume: 0.3, loop: true }
              );
              processedClipPath = musicClipPath;
            }
          }

          // Move final clip to output directory
          fs.renameSync(processedClipPath, finalClipPath);

          // Generate thumbnail
          try {
            await videoProcessor.generateThumbnail(finalClipPath, thumbnailPath);
          } catch (thumbErr) {
            console.warn(`Warning: Could not generate thumbnail for clip ${i + 1}`);
          }

          // Save clip to database
          const clip = ClipModel.create({
            video_id: videoId,
            start_time: segment.startTime,
            end_time: segment.endTime,
            duration: segment.duration,
            title: `Clip ${i + 1}: ${segment.text.substring(0, 50)}...`,
            description: segment.text,
            transcription: segment.text,
            captions_json: JSON.stringify(adjustedCaptions),
            file_path: finalClipPath,
            thumbnail_path: thumbnailPath,
            music_track: addMusic ? musicTrack : null,
            effects_applied: JSON.stringify(effects),
            status: 'completed'
          });

          generatedClips.push(clip);

          // Clean up temporary files
          videoProcessor.cleanupTempFiles([
            tempClipPath,
            subtitledClipPath,
            processedClipPath,
            assPath,
            srtPath
          ]);

        } catch (clipError) {
          console.error(`Error processing clip ${i + 1}:`, clipError);
          // Continue with next clip even if one fails
        }
      }

      // Update video status
      VideoModel.updateStatus(videoId, 'completed');

      console.log(`✅ Successfully generated ${generatedClips.length} clips`);
      return generatedClips;

    } catch (error) {
      console.error('Error generating clips:', error);
      VideoModel.updateStatus(videoId, 'failed');
      throw error;
    }
  }

  /**
   * Get available music tracks
   */
  getAvailableMusic() {
    const musicDir = path.join(__dirname, '../../music_library');
    
    if (!fs.existsSync(musicDir)) {
      return [];
    }

    const files = fs.readdirSync(musicDir);
    const musicTracks = [];

    files.forEach(file => {
      const ext = path.extname(file).toLowerCase();
      if (['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) {
        const stats = fs.statSync(path.join(musicDir, file));
        
        // Try to get duration using ffprobe
        let duration = 0;
        try {
          const metadata = require('fluent-ffmpeg').ffprobeSync(path.join(musicDir, file));
          duration = metadata.format.duration || 0;
        } catch (e) {
          duration = 0;
        }

        musicTracks.push({
          id: file,
          title: path.basename(file, ext),
          file_path: file,
          duration: duration,
          size: stats.size
        });
      }
    });

    return musicTracks;
  }

  /**
   * Export clip for download
   */
  async exportClip(clipId) {
    const clip = ClipModel.findById(clipId);
    
    if (!clip) {
      throw new Error('Clip not found');
    }

    if (clip.status !== 'completed' || !clip.file_path) {
      throw new Error('Clip is not ready for export');
    }

    // Increment view count
    ClipModel.incrementViewCount(clipId);

    return {
      id: clip.id,
      title: clip.title,
      filePath: clip.file_path,
      thumbnailPath: clip.thumbnail_path,
      downloadUrl: `/output/${path.basename(clip.file_path)}`,
      thumbnailUrl: clip.thumbnail_path ? `/output/${path.basename(clip.thumbnail_path)}` : null
    };
  }

  /**
   * Delete video and all associated clips
   */
  async deleteVideo(videoId) {
    const video = VideoModel.findById(videoId);
    
    if (!video) {
      throw new Error('Video not found');
    }

    // Get all clips for this video
    const clips = ClipModel.findByVideoId(videoId);

    // Delete clip files
    clips.forEach(clip => {
      try {
        if (clip.file_path && fs.existsSync(clip.file_path)) {
          fs.unlinkSync(clip.file_path);
        }
        if (clip.thumbnail_path && fs.existsSync(clip.thumbnail_path)) {
          fs.unlinkSync(clip.thumbnail_path);
        }
      } catch (err) {
        console.error(`Error deleting clip files:`, err);
      }
    });

    // Delete clips from database
    ClipModel.deleteByVideoId(videoId);

    // Delete original video file
    try {
      if (video.file_path && fs.existsSync(video.file_path)) {
        fs.unlinkSync(video.file_path);
      }
    } catch (err) {
      console.error(`Error deleting video file:`, err);
    }

    // Delete video from database
    VideoModel.delete(videoId);

    return { success: true, message: 'Video and all clips deleted successfully' };
  }
}

module.exports = new ClipGeneratorService();
