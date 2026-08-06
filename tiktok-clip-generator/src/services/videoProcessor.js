const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

class VideoProcessorService {
  constructor() {
    this.tempDir = path.join(__dirname, '../../temp');
    this.outputDir = path.join(__dirname, '../../output');
    
    // Ensure directories exist
    [this.tempDir, this.outputDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Get video duration
   */
  async getVideoDuration(videoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) reject(err);
        else resolve(metadata.format.duration);
      });
    });
  }

  /**
   * Get video metadata
   */
  async getVideoMetadata(videoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) reject(err);
        else resolve(metadata);
      });
    });
  }

  /**
   * Extract a clip from video
   */
  async extractClip(inputPath, outputPath, startTime, duration, options = {}) {
    const {
      width = 1080,
      height = 1920,
      fps = 30,
      videoCodec = 'libx264',
      audioCodec = 'aac',
      videoBitrate = '5000k',
      audioBitrate = '192k'
    } = options;

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(startTime)
        .setDuration(duration)
        .videoFilters([
          {
            filter: 'scale',
            options: {
              w: width,
              h: height,
              forceOriginalAspectRatio: 'decrease',
              aspect: `${width}/${height}`
            }
          },
          {
            filter: 'pad',
            options: {
              width: width,
              height: height,
              x: '(ow-iw)/2',
              y: '(oh-ih)/2',
              color: 'black'
            }
          }
        ])
        .outputOptions([
          `-vf fps=${fps}`,
          `-b:v ${videoBitrate}`,
          `-b:a ${audioBitrate}`
        ])
        .videoCodec(videoCodec)
        .audioCodec(audioCodec)
        .outputOptions(['-movflags faststart'])
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .run();
    });
  }

  /**
   * Add subtitles to video
   */
  async addSubtitles(inputPath, outputPath, subtitlePath, options = {}) {
    const {
      fontSize = 48,
      fontColor = 'white',
      borderColor = 'black',
      borderWidth = 2,
      position = 'bottom',
      yOffset = 100
    } = options;

    const isASS = subtitlePath.endsWith('.ass');
    
    return new Promise((resolve, reject) => {
      let command = ffmpeg(inputPath);

      if (isASS) {
        // ASS subtitles with full styling
        command.videoFilters(`ass='${subtitlePath.replace(/:/g, '\\:')}'`);
      } else {
        // SRT subtitles with basic styling
        command.videoFilters([
          {
            filter: 'subtitles',
            options: {
              filename: subtitlePath.replace(/:/g, '\\:'),
              force_style: `FontName=Arial,FontSize=${fontSize},PrimaryColour=&HFFFFFF&,OutlineColour=&H000000&,Outline=${borderWidth},Alignment=2,MarginV=${yOffset}`
            }
          }
        ]);
      }

      command
        .videoCodec('libx264')
        .audioCodec('aac')
        .outputOptions(['-movflags faststart'])
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .run();
    });
  }

  /**
   * Add background music to video
   */
  async addBackgroundMusic(videoPath, musicPath, outputPath, options = {}) {
    const {
      musicVolume = 0.3,
      originalVolume = 1.0,
      fadeIn = 0,
      fadeOut = 0,
      loop = false
    } = options;

    return new Promise((resolve, reject) => {
      let command = ffmpeg();

      // Add video input
      command.input(videoPath);

      // Add music input
      if (loop) {
        command.input(musicPath).inputOptions(['-stream_loop -1']);
      } else {
        command.input(musicPath);
      }

      // Configure audio mixing
      command.complexFilter([
        `[0:a]volume=${originalVolume}[original]`,
        `[1:a]volume=${musicVolume}${fadeIn > 0 ? `,afade=t=in:st=0:d=${fadeIn}` : ''}${fadeOut > 0 ? `,afade=t=out:st=${fadeOut}:d=${fadeOut}` : ''}[music]`,
        `[original][music]amix=inputs=2:duration=first:dropout_transition=2[audio]`
      ])
      .outputOptions([
        '-map 0:v',
        '-map [audio]',
        '-c:v copy',
        '-c:a aac',
        '-shortest',
        '-movflags faststart'
      ])
      .save(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', (err) => reject(err))
      .run();
    });
  }

  /**
   * Apply effects to video
   */
  async applyEffects(inputPath, outputPath, effects = []) {
    return new Promise((resolve, reject) => {
      let command = ffmpeg(inputPath);
      const filters = [];

      effects.forEach(effect => {
        switch (effect.type) {
          case 'brightness':
            filters.push({
              filter: 'eq',
              options: { brightness: effect.value || 0 }
            });
            break;
          
          case 'contrast':
            filters.push({
              filter: 'eq',
              options: { contrast: effect.value || 1 }
            });
            break;
          
          case 'saturation':
            filters.push({
              filter: 'eq',
              options: { saturation: effect.value || 1 }
            });
            break;
          
          case 'blur':
            filters.push({
              filter: 'boxblur',
              options: { luma_radius: effect.value || 2 }
            });
            break;
          
          case 'sharpen':
            filters.push({
              filter: 'unsharp',
              options: { 
                luma_m: effect.value || 5,
                luma:r: effect.value || 1.5 
              }
            });
            break;
          
          case 'vignette':
            filters.push({
              filter: 'vignette',
              options: { angle: effect.value || 1 }
            });
            break;
          
          case 'zoom':
            // Slow zoom effect
            filters.push({
              filter: 'zoompan',
              options: {
                z: `min(zoom+${(effect.value || 0.01)}, 1.5)`,
                d: 720,
                x: 'iw/2-(iw/zoom/2)',
                y: 'ih/2-(ih/zoom/2)',
                s: `${effect.width || 1080}x${effect.height || 1920}`
              }
            });
            break;
          
          case 'speed':
            command.filter('setpts', `${1 / (effect.value || 1)}*PTS`);
            break;
        }
      });

      if (filters.length > 0) {
        command.videoFilters(filters);
      }

      command
        .videoCodec('libx264')
        .audioCodec('aac')
        .outputOptions(['-movflags faststart'])
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .run();
    });
  }

  /**
   * Add transitions between clips
   */
  async mergeWithTransition(clips, outputPath, transition = 'fade', duration = 1) {
    return new Promise((resolve, reject) => {
      if (clips.length === 1) {
        fs.copyFileSync(clips[0], outputPath);
        return resolve(outputPath);
      }

      let command = ffmpeg();
      
      // Add all clips as inputs
      clips.forEach(clip => command.input(clip));

      // Build complex filter for transitions
      const filterParts = [];
      let lastOutput = '[0:v]';

      for (let i = 1; i < clips.length; i++) {
        const prevOutput = lastOutput;
        const nextInput = `[${i}:v]`;
        const currentOutput = `[v${i}]`;

        if (transition === 'fade') {
          filterParts.push(
            `${prevOutput}${nextInput}xfade=transition=fade:duration=${duration}:offset=${i - 1}${currentOutput}`
          );
        } else if (transition === 'wipeleft') {
          filterParts.push(
            `${prevOutput}${nextInput}xfade=transition=wipeleft:duration=${duration}:offset=${i - 1}${currentOutput}`
          );
        } else if (transition === 'wiperight') {
          filterParts.push(
            `${prevOutput}${nextInput}xfade=transition=wiperight:duration=${duration}:offset=${i - 1}${currentOutput}`
          );
        } else if (transition === 'slidedown') {
          filterParts.push(
            `${prevOutput}${nextInput}xfade=transition=slidedown:duration=${duration}:offset=${i - 1}${currentOutput}`
          );
        }

        lastOutput = currentOutput;
      }

      // Also merge audio
      const audioInputs = clips.map((_, i) => `[${i}:a]`).join('');
      filterParts.push(`${audioInputs}amerge=inputs=${clips.length}[audio]`);

      command.complexFilter(filterParts.join(';'))
        .outputOptions([
          '-map [audio]',
          '-c:v libx264',
          '-c:a aac',
          '-movflags faststart'
        ])
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .run();
    });
  }

  /**
   * Generate thumbnail from video
   */
  async generateThumbnail(videoPath, outputPath, timePosition = '25%') {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({
          timestamps: [timePosition],
          filename: path.basename(outputPath),
          folder: path.dirname(outputPath),
          size: '1080x1920'
        })
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err));
    });
  }

  /**
   * Convert video to TikTok format (9:16 vertical)
   */
  async convertToTikTokFormat(inputPath, outputPath, options = {}) {
    const {
      width = 1080,
      height = 1920,
      fps = 30,
      fitMode = 'crop' // 'crop' or 'fit'
    } = options;

    return new Promise((resolve, reject) => {
      let command = ffmpeg(inputPath);

      if (fitMode === 'crop') {
        // Crop to fill vertical frame
        command.videoFilters([
          {
            filter: 'crop',
            options: {
              out_w: 'ih*(9/16)',
              out_h: 'ih',
              x: '(ow-iw)/2',
              y: 0
            }
          },
          {
            filter: 'scale',
            options: {
              w: width,
              h: height
            }
          }
        ]);
      } else {
        // Fit with padding
        command.videoFilters([
          {
            filter: 'scale',
            options: {
              w: width,
              h: height,
              forceOriginalAspectRatio: 'decrease'
            }
          },
          {
            filter: 'pad',
            options: {
              width: width,
              height: height,
              x: '(ow-iw)/2',
              y: '(oh-ih)/2',
              color: 'black'
            }
          }
        ]);
      }

      command
        .fps(fps)
        .videoCodec('libx264')
        .audioCodec('aac')
        .outputOptions(['-movflags faststart'])
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .run();
    });
  }

  /**
   * Clean up temporary files
   */
  cleanupTempFiles(files) {
    files.forEach(file => {
      try {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      } catch (err) {
        console.error(`Error deleting ${file}:`, err);
      }
    });
  }
}

module.exports = new VideoProcessorService();
