const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');

class SubtitleService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  /**
   * Extrage audio din video și generează subtitrări cu Whisper
   */
  async generateSubtitles(videoPath, outputSrtPath) {
    try {
      // Extrage audio din video
      const audioPath = videoPath.replace(/\.[^/.]+$/, '.mp3');
      
      await this.extractAudio(videoPath, audioPath);

      // Trimite audio către Whisper API
      const transcription = await this.openai.audio.transcriptions.create({
        file: fs.createReadStream(audioPath),
        model: 'whisper-1',
        response_format: 'verbose_json',
        timestamp_granularities: ['segment']
      });

      // Generează fișier SRT
      const srtContent = this.generateSRT(transcription.segments || []);
      fs.writeFileSync(outputSrtPath, srtContent);

      // Curăță fișierul audio temporar
      fs.unlinkSync(audioPath);

      return {
        success: true,
        subtitles: transcription.segments || [],
        srtPath: outputSrtPath
      };
    } catch (error) {
      console.error('Eroare la generarea subtitrărilor:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Extrage audio din video folosind ffmpeg
   */
  async extractAudio(videoPath, audioPath) {
    const ffmpeg = require('fluent-ffmpeg');
    
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .outputOptions([
          '-vn',
          '-acodec libmp3lame',
          '-ab 128k'
        ])
        .on('end', () => resolve(audioPath))
        .on('error', (err) => reject(err))
        .save(audioPath);
    });
  }

  /**
   * Generează conținut SRT din segmentele Whisper
   */
  generateSRT(segments) {
    let srt = '';
    
    segments.forEach((segment, index) => {
      const startTime = this.formatTime(segment.start);
      const endTime = this.formatTime(segment.end);
      const text = segment.text.trim();
      
      srt += `${index + 1}\n`;
      srt += `${startTime} --> ${endTime}\n`;
      srt += `${text}\n\n`;
    });

    return srt;
  }

  /**
   * Formatează timpul în format SRT (HH:MM:SS,mmm)
   */
  formatTime(seconds) {
    const date = new Date(seconds * 1000);
    const hours = date.getUTCHours().toString().padStart(2, '0');
    const minutes = date.getUTCMinutes().toString().padStart(2, '0');
    const secs = date.getUTCSeconds().toString().padStart(2, '0');
    const ms = date.getUTCMilliseconds().toString().padStart(3, '0');
    
    return `${hours}:${minutes}:${secs},${ms}`;
  }

  /**
   * Traduce subtitrările într-o altă limbă
   */
  async translateSubtitles(srtPath, targetLanguage = 'ro') {
    try {
      const srtContent = fs.readFileSync(srtPath, 'utf-8');
      
      const translation = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `Tradu următoarele subtitrări în limba ${targetLanguage}. Păstrează formatul SRT exact.`
          },
          {
            role: 'user',
            content: srtContent
          }
        ]
      });

      const translatedPath = srtPath.replace('.srt', `_${targetLanguage}.srt`);
      fs.writeFileSync(translatedPath, translation.choices[0].message.content);

      return {
        success: true,
        translatedPath
      };
    } catch (error) {
      console.error('Eroare la traducerea subtitrărilor:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = SubtitleService;
