const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

class AudioGenerator {
  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY;
    this.baseURL = 'https://api.elevenlabs.io/v1';
    // Voice ID default (Rachel - voce populară)
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
  }

  async generateAudio(text, outputFilename) {
    const outputPath = path.join(process.env.UPLOAD_DIR || './uploads', outputFilename);

    try {
      const response = await axios.post(
        `${this.baseURL}/text-to-speech/${this.voiceId}`,
        {
          text: text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75
          }
        },
        {
          headers: {
            'xi-api-key': this.apiKey,
            'Content-Type': 'application/json'
          },
          responseType: 'arraybuffer'
        }
      );

      await fs.writeFile(outputPath, Buffer.from(response.data));
      console.log(`Audio generat: ${outputPath}`);
      
      return {
        success: true,
        path: outputPath,
        filename: outputFilename
      };
    } catch (error) {
      console.error('Eroare la generarea audio:', error.message);
      
      // Fallback: creează un fișier audio gol pentru demo
      if (error.response?.status === 401 || !this.apiKey) {
        console.log('API Key invalid sau lipsește, se folosește fallback');
        return this.createFallbackAudio(outputPath);
      }
      
      throw error;
    }
  }

  async createFallbackAudio(outputPath) {
    // Creează un fișier marker pentru demo
    await fs.writeFile(outputPath, 'AUDIO_FALLBACK');
    
    return {
      success: true,
      path: outputPath,
      filename: path.basename(outputPath),
      fallback: true
    };
  }

  async getVoices() {
    try {
      const response = await axios.get(`${this.baseURL}/voices`, {
        headers: {
          'xi-api-key': this.apiKey
        }
      });

      return response.data.voices;
    } catch (error) {
      console.error('Eroare la preluarea vocilor:', error.message);
      return [];
    }
  }
}

module.exports = new AudioGenerator();
