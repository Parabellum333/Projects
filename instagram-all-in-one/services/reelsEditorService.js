const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

class ReelsEditorService {
  constructor() {
    this.ffmpegPath = process.env.FFMPEG_PATH || '/usr/bin/ffmpeg';
    this.ffprobePath = process.env.FFPROBE_PATH || '/usr/bin/ffprobe';
    this.outputDir = path.join(__dirname, '..', 'public', 'uploads', 'reels');
    
    // Ensure output directory exists
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }

    ffmpeg.setFfmpegPath(this.ffmpegPath);
    ffmpeg.setFfprobePath(this.ffprobePath);
  }

  // Trim video
  async trimVideo(inputPath, startTime, endTime, userId) {
    const outputFilename = `trimmed_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    // Ensure user directory exists
    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(startTime)
        .setDuration(endTime - startTime)
        .output(outputPath)
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }))
        .run();
    });
  }

  // Add music to video
  async addMusicToVideo(videoPath, audioPath, volume = 0.5, userId) {
    const outputFilename = `with_music_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .input(audioPath)
        .audioCodec('aac')
        .audioBitrate('128k')
        .outputOptions([
          '-map 0:v:0',
          '-map 1:a:0',
          `-filter:a:1 "volume=${volume}"`,
          '-shortest'
        ])
        .output(outputPath)
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }))
        .run();
    });
  }

  // Add subtitles to video
  async addSubtitles(videoPath, subtitles, userId) {
    const outputFilename = `subtitled_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    // Create SRT file from subtitles array
    const srtContent = this.generateSRT(subtitles);
    const srtPath = path.join(userDir, `subtitles_${uuidv4()}.srt`);
    fs.writeFileSync(srtPath, srtContent);

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .input(srtPath)
        .outputOptions([
          '-vf', `subtitles=${srtPath.replace(/:/g, '\\:').replace(/'/g, "'\\''")}:force_style='FontSize=24,PrimaryColour=&HFFFFFF&,OutlineColour=&H000000&,BackColour=&H80000000&,Bold=-1,Alignment=2,MarginV=20'`
        ])
        .output(outputPath)
        .on('end', () => {
          // Clean up SRT file
          fs.unlinkSync(srtPath);
          resolve({ success: true, outputPath });
        })
        .on('error', (err) => reject({ success: false, error: err.message }))
        .run();
    });
  }

  // Generate SRT content from subtitles array
  generateSRT(subtitles) {
    return subtitles.map((sub, index) => {
      const startTime = this.formatSRTTime(sub.start);
      const endTime = this.formatSRTTime(sub.end);
      return `${index + 1}\n${startTime} --> ${endTime}\n${sub.text}\n`;
    }).join('\n');
  }

  // Format time for SRT (seconds to HH:MM:SS,mmm)
  formatSRTTime(seconds) {
    const date = new Date(0);
    date.setMilliseconds(seconds * 1000);
    return date.toISOString().substr(11, 12).replace('.', ',');
  }

  // Apply filters/effects to video
  async applyEffects(videoPath, effects, userId) {
    const outputFilename = `effects_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    let command = ffmpeg(videoPath);

    // Apply video filters based on effects
    const filterComplex = this.buildFilterComplex(effects);
    
    if (filterComplex) {
      command = command.videoFilters(filterComplex);
    }

    return new Promise((resolve, reject) => {
      command
        .output(outputPath)
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }))
        .run();
    });
  }

  // Build FFmpeg filter complex string
  buildFilterComplex(effects) {
    const filters = [];

    if (effects.includes('grayscale')) {
      filters.push('grayscale');
    }
    if (effects.includes('sepia')) {
      filters.push('sepia');
    }
    if (effects.includes('blur')) {
      filters.push('boxblur=10:1');
    }
    if (effects.includes('sharpen')) {
      filters.push('unsharp=5:5:1.0:5:5:0.0');
    }
    if (effects.includes('brightness_up')) {
      filters.push('eq=brightness=0.2');
    }
    if (effects.includes('brightness_down')) {
      filters.push('eq=brightness=-0.2');
    }
    if (effects.includes('contrast_up')) {
      filters.push('eq=contrast=1.5');
    }
    if (effects.includes('vintage')) {
      filters.push('curves=vintage');
    }

    return filters.length > 0 ? filters.join(',') : null;
  }

  // Resize video for Instagram Reels (9:16 aspect ratio)
  async resizeForReels(videoPath, userId) {
    const outputFilename = `reels_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .videoFilters([
          'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black'
        ])
        .outputOptions([
          '-c:v libx264',
          '-preset medium',
          '-crf 23',
          '-c:a aac',
          '-b:a 128k'
        ])
        .output(outputPath)
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }))
        .run();
    });
  }

  // Create thumbnail from video
  async createThumbnail(videoPath, userId, timestamp = 1) {
    const outputFilename = `thumbnail_${uuidv4()}.jpg`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({
          timestamps: [timestamp],
          filename: outputFilename,
          folder: userDir,
          size: '640x?'
        })
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }));
    });
  }

  // Get video duration
  async getVideoDuration(videoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject({ success: false, error: err.message });
        } else {
          resolve({
            success: true,
            duration: metadata.format.duration,
            width: metadata.streams[0]?.width,
            height: metadata.streams[0]?.height
          });
        }
      });
    });
  }

  // Merge multiple video clips
  async mergeVideos(videoPaths, userId) {
    const outputFilename = `merged_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      const mergeCommand = ffmpeg();
      
      videoPaths.forEach(path => {
        mergeCommand.input(path);
      });

      mergeCommand
        .mergeToFile(outputPath, userDir)
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }));
    });
  }

  // Add transition between clips
  async addTransition(videoPath, transitionType = 'fade', duration = 0.5, userId) {
    // This is a simplified version - full transition support requires more complex filtering
    const outputFilename = `transition_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    let filter;
    switch (transitionType) {
      case 'fade':
        filter = 'fade=t=in:st=0:d=' + duration;
        break;
      case 'crossfade':
        filter = 'xfade=transition=fade:duration=' + duration;
        break;
      default:
        filter = null;
    }

    return new Promise((resolve, reject) => {
      let command = ffmpeg(videoPath);
      
      if (filter) {
        command = command.videoFilters(filter);
      }

      command
        .output(outputPath)
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }))
        .run();
    });
  }

  // Compress video for Instagram
  async compressVideo(videoPath, userId, quality = 'medium') {
    const outputFilename = `compressed_${uuidv4()}.mp4`;
    const outputPath = path.join(this.outputDir, userId, outputFilename);

    const userDir = path.join(this.outputDir, userId);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    let crf = 23; // Medium quality by default
    if (quality === 'high') crf = 18;
    if (quality === 'low') crf = 28;

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .outputOptions([
          '-c:v libx264',
          `-crf ${crf}`,
          '-preset slow',
          '-c:a aac',
          '-b:a 128k',
          '-movflags +faststart'
        ])
        .output(outputPath)
        .on('end', () => resolve({ success: true, outputPath }))
        .on('error', (err) => reject({ success: false, error: err.message }))
        .run();
    });
  }

  // Full Reels processing pipeline
  async processReel(projectData, userId) {
    try {
      let currentPath = projectData.sourceVideoUrl;
      const steps = [];

      // Step 1: Trim if needed
      if (projectData.trimStart && projectData.trimEnd) {
        const result = await this.trimVideo(currentPath, projectData.trimStart, projectData.trimEnd, userId);
        currentPath = result.outputPath;
        steps.push('trim');
      }

      // Step 2: Resize for Reels
      const resized = await this.resizeForReels(currentPath, userId);
      currentPath = resized.outputPath;
      steps.push('resize');

      // Step 3: Add effects if any
      if (projectData.effects && projectData.effects.length > 0) {
        const effectsResult = await this.applyEffects(currentPath, projectData.effects, userId);
        currentPath = effectsResult.outputPath;
        steps.push('effects');
      }

      // Step 4: Add subtitles if any
      if (projectData.subtitles && projectData.subtitles.length > 0) {
        const subtitlesResult = await this.addSubtitles(currentPath, projectData.subtitles, userId);
        currentPath = subtitlesResult.outputPath;
        steps.push('subtitles');
      }

      // Step 5: Add music if specified
      if (projectData.musicUrl) {
        const musicResult = await this.addMusicToVideo(currentPath, projectData.musicUrl, 0.5, userId);
        currentPath = musicResult.outputPath;
        steps.push('music');
      }

      // Step 6: Compress for Instagram
      const finalResult = await this.compressVideo(currentPath, userId);
      
      return {
        success: true,
        outputPath: finalResult.outputPath,
        steps: steps
      };
    } catch (error) {
      console.error('Error processing Reel:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new ReelsEditorService();
