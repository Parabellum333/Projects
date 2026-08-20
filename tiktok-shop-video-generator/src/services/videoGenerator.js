const ffmpeg = require('fluent-ffmpeg');
const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

class VideoGenerator {
  constructor() {
    this.width = parseInt(process.env.VIDEO_WIDTH) || 1080;
    this.height = parseInt(process.env.VIDEO_HEIGHT) || 1920;
    this.fps = parseInt(process.env.VIDEO_FPS) || 30;
  }

  async downloadImage(url, outputPath) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 10000
      });
      
      await fs.writeFile(outputPath, Buffer.from(response.data));
      return outputPath;
    } catch (error) {
      console.error(`Eroare la descărcarea imaginii ${url}:`, error.message);
      return null;
    }
  }

  async createVideoFromImages(images, audioPath, script, outputPath) {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const tempDir = path.join(uploadDir, 'temp');
    
    // Creează directorul temp
    await fs.mkdir(tempDir, { recursive: true });

    // Descarcă imaginile
    const downloadedImages = [];
    for (let i = 0; i < images.length; i++) {
      const imgPath = path.join(tempDir, `image_${i}.jpg`);
      const downloaded = await this.downloadImage(images[i], imgPath);
      if (downloaded) {
        downloadedImages.push(downloaded);
      }
    }

    if (downloadedImages.length === 0) {
      throw new Error('Nu s-au putut descărca imagini');
    }

    // Obține durata audio-ului
    const audioDuration = await this.getAudioDuration(audioPath);
    const imageDuration = audioDuration / downloadedImages.length;

    // Creează lista de fișiere pentru ffmpeg
    const fileList = path.join(tempDir, 'images.txt');
    let fileListContent = '';
    
    for (const imgPath of downloadedImages) {
      fileListContent += `file '${imgPath}'\nduration ${imageDuration}\n`;
    }
    
    await fs.writeFile(fileList, fileListContent);

    // Generare subtitrări
    const subtitleFile = await this.createSubtitles(script, audioDuration, tempDir);

    return new Promise((resolve, reject) => {
      const videoOutput = path.join(uploadDir, outputPath);

      ffmpeg()
        .input(fileList)
        .inputFormat('concat')
        .inputOptions(['-safe 0'])
        .input(audioPath)
        .outputOptions([
          '-c:v libx264',
          '-preset medium',
          '-crf 23',
          `-vf scale=${this.width}:${this.height},fps=${this.fps}`,
          '-c:a aac',
          '-b:a 128k',
          '-shortest'
        ])
        .on('start', (cmd) => {
          console.log('FFmpeg command:', cmd);
        })
        .on('progress', (progress) => {
          console.log(`Progres video: ${Math.round(progress.percent || 0)}%`);
        })
        .on('end', async () => {
          console.log(`Video generat: ${videoOutput}`);
          
          // Curăță fișierele temporare
          await this.cleanupTempFiles(tempDir);
          
          resolve({
            success: true,
            path: videoOutput,
            filename: outputPath
          });
        })
        .on('error', (err) => {
          console.error('Eroare FFmpeg:', err.message);
          reject(err);
        })
        .save(videoOutput);
    });
  }

  async getAudioDuration(audioPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(audioPath, (err, metadata) => {
        if (err) {
          reject(err);
        } else {
          resolve(metadata.format.duration || 30);
        }
      });
    });
  }

  async createSubtitles(script, duration, tempDir) {
    const subtitlePath = path.join(tempDir, 'subtitles.srt');
    
    // Împarte scriptul în segmente pentru subtitrări
    const segments = [
      { start: 0, end: duration * 0.3, text: script.hook || '' },
      { start: duration * 0.3, end: duration * 0.8, text: script.body || '' },
      { start: duration * 0.8, end: duration, text: script.cta || '' }
    ];

    let srtContent = '';
    let index = 1;

    for (const segment of segments) {
      if (segment.text.trim()) {
        const startTime = this.formatSRTTime(segment.start);
        const endTime = this.formatSRTTime(segment.end);
        
        srtContent += `${index}\n${startTime} --> ${endTime}\n${segment.text}\n\n`;
        index++;
      }
    }

    await fs.writeFile(subtitlePath, srtContent);
    return subtitlePath;
  }

  formatSRTTime(seconds) {
    const date = new Date(0);
    date.setMilliseconds(seconds * 1000);
    return date.toISOString().substr(11, 12).replace('.', ',');
  }

  async cleanupTempFiles(tempDir) {
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (error) {
      console.error('Eroare la curățarea fișierelor temporare:', error.message);
    }
  }
}

module.exports = new VideoGenerator();
