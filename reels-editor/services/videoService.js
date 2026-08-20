const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

class VideoService {
  /**
   * Taie video la 15 secunde
   */
  static async trimVideo(inputPath, outputPath, duration = 15) {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setDuration(duration)
        .outputOptions([
          '-c:v libx264',
          '-preset medium',
          '-crf 23',
          '-c:a aac',
          '-b:a 128k'
        ])
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .save(outputPath);
    });
  }

  /**
   * Adaugă muzică peste video
   */
  static async addMusic(videoPath, musicPath, outputPath, volume = 0.3) {
    return new Promise((resolve, reject) => {
      ffmpeg()
        .input(videoPath)
        .input(musicPath)
        .complexFilter([
          '[1:a]volume=' + volume + '[bg]',
          '[0:a][bg]amix=inputs=2:duration=shortest[out]'
        ])
        .outputOptions([
          '-map 0:v',
          '-map [out]',
          '-c:v copy',
          '-c:a aac',
          '-b:a 192k',
          '-shortest'
        ])
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .save(outputPath);
    });
  }

  /**
   * Aplică filtre și efecte
   */
  static async applyFilters(videoPath, outputPath, filters = []) {
    const filterComplex = [];
    
    // Filtre disponibile
    const availableFilters = {
      'grayscale': 'colorchannelmixer=.3:.4:.3:0:.3:.4:.3:0:.3:.4:.3',
      'sepia': 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131',
      'brightness': (value) => `eq=brightness=${value}`,
      'contrast': (value) => `eq=contrast=${value}`,
      'saturation': (value) => `eq=saturation=${value}`,
      'blur': (value) => `boxblur=${value}`,
      'sharpen': (value) => `unsharp=5:5:${value}`,
      'vintage': 'curves=vintage',
      'dramatic': 'curves=dramatic',
      'fade_in': 'fade=in:0:30',
      'fade_out': 'fade=out:0:30'
    };

    for (const filter of filters) {
      if (typeof availableFilters[filter.name] === 'function') {
        filterComplex.push(availableFilters[filter.name](filter.value));
      } else if (availableFilters[filter.name]) {
        filterComplex.push(availableFilters[filter.name]);
      }
    }

    return new Promise((resolve, reject) => {
      let command = ffmpeg(videoPath);
      
      if (filterComplex.length > 0) {
        command.videoFilters(filterComplex);
      }

      command
        .outputOptions([
          '-c:v libx264',
          '-preset medium',
          '-crf 23',
          '-c:a copy'
        ])
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .save(outputPath);
    });
  }

  /**
   * Obține informații despre video
   */
  static async getVideoInfo(videoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) reject(err);
        else {
          resolve({
            duration: metadata.format.duration,
            size: metadata.format.size,
            width: metadata.streams[0]?.width || 0,
            height: metadata.streams[0]?.height || 0,
            codec: metadata.streams[0]?.codec_name || 'unknown'
          });
        }
      });
    });
  }

  /**
   * Concatenează subtitrări în video
   */
  static async addSubtitles(videoPath, subtitlesPath, outputPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .videoFilters(`subtitles='${subtitlesPath.replace(/:/g, '\\:')}'`)
        .outputOptions([
          '-c:v libx264',
          '-preset medium',
          '-crf 23',
          '-c:a copy'
        ])
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .save(outputPath);
    });
  }

  /**
   * Formatează video pentru Reels (9:16 aspect ratio)
   */
  static async formatForReels(videoPath, outputPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .videoFilters([
          'crop=ih*(9/16):ih',
          'scale=1080:1920'
        ])
        .outputOptions([
          '-c:v libx264',
          '-preset medium',
          '-crf 23',
          '-c:a aac',
          '-b:a 128k'
        ])
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .save(outputPath);
    });
  }
}

module.exports = VideoService;
