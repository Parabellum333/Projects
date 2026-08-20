const OpenAI = require('openai');
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

class WhisperService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  /**
   * Extract audio from video file
   */
  async extractAudio(videoPath, outputPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .audioFrequency(16000)
        .audioChannels(1)
        .audioCodec('pcm_s16le')
        .outputOptions('-ar 16000')
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .run();
    });
  }

  /**
   * Transcribe audio using OpenAI Whisper API
   */
  async transcribe(audioPath) {
    try {
      const transcription = await this.openai.audio.transcriptions.create({
        file: fs.createReadStream(audioPath),
        model: 'whisper-1',
        response_format: 'verbose_json',
        timestamp_granularities: ['word', 'segment']
      });

      return {
        text: transcription.text,
        segments: transcription.segments || [],
        words: transcription.words || []
      };
    } catch (error) {
      console.error('Whisper API error:', error);
      throw error;
    }
  }

  /**
   * Generate captions with timing information
   */
  async generateCaptions(videoPath, tempDir) {
    const audioPath = path.join(tempDir, `audio_${Date.now()}.wav`);
    
    try {
      // Extract audio
      await this.extractAudio(videoPath, audioPath);
      
      // Transcribe audio
      const transcription = await this.transcribe(audioPath);
      
      // Format captions for video editing
      const captions = this.formatCaptions(transcription);
      
      // Clean up audio file
      fs.unlinkSync(audioPath);
      
      return {
        fullText: transcription.text,
        captions: captions,
        segments: transcription.segments
      };
    } catch (error) {
      // Clean up on error
      if (fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }
      throw error;
    }
  }

  /**
   * Format captions for SRT or ASS subtitle files
   */
  formatCaptions(transcription) {
    const captions = [];
    
    if (transcription.words && transcription.words.length > 0) {
      // Group words into sentences/phrases
      let currentGroup = [];
      let groupStart = null;
      
      transcription.words.forEach((word, index) => {
        if (!groupStart) {
          groupStart = word.start;
        }
        
        currentGroup.push(word);
        
        // Create caption segment every 3-5 words or at punctuation
        const shouldBreak = 
          currentGroup.length >= 5 ||
          (word.word.match(/[.!?]$/) && currentGroup.length >= 2) ||
          index === transcription.words.length - 1;
        
        if (shouldBreak) {
          const groupEnd = currentGroup[currentGroup.length - 1].end;
          const text = currentGroup.map(w => w.word).join(' ');
          
          captions.push({
            start: groupStart,
            end: groupEnd,
            text: text.trim(),
            words: [...currentGroup]
          });
          
          currentGroup = [];
          groupStart = null;
        }
      });
    } else if (transcription.segments && transcription.segments.length > 0) {
      // Use segments if words are not available
      transcription.segments.forEach(segment => {
        captions.push({
          start: segment.start,
          end: segment.end,
          text: segment.text.trim(),
          words: []
        });
      });
    }
    
    return captions;
  }

  /**
   * Generate SRT subtitle file
   */
  generateSRT(captions, outputPath) {
    const srtContent = captions.map((caption, index) => {
      const startTime = this.formatTime(caption.start);
      const endTime = this.formatTime(caption.end);
      
      return `${index + 1}
${startTime} --> ${endTime}
${caption.text}
`;
    }).join('\n');
    
    fs.writeFileSync(outputPath, srtContent, 'utf8');
    return outputPath;
  }

  /**
   * Generate ASS subtitle file (for styled captions)
   */
  generateASS(captions, outputPath, style = {}) {
    const defaultStyle = {
      fontName: 'Arial',
      fontSize: 48,
      primaryColor: '&H00FFFFFF',
      outlineColor: '&H00000000',
      backColor: '&H00000000',
      bold: '1',
      outline: '2',
      shadow: '0',
      alignment: '2',
      ...style
    };

    const assHeader = `[Script Info]
Title: TikTok Captions
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Outline, Shadow, Alignment
Style: Default,${defaultStyle.fontName},${defaultStyle.fontSize},${defaultStyle.primaryColor},${defaultStyle.outlineColor},${defaultStyle.backColor},${defaultStyle.bold},${defaultStyle.outline},${defaultStyle.shadow},${defaultStyle.alignment}

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

    const events = captions.map(caption => {
      const startTime = this.formatASSTime(caption.start);
      const endTime = this.formatASSTime(caption.end);
      const escapedText = caption.text.replace(/\\/g, '\\\\').replace('{', '\\{').replace('}', '\\}');
      
      return `Dialogue: 0,${startTime},${endTime},Default,,0,0,0,,${escapedText}`;
    }).join('\n');

    const assContent = assHeader + events;
    fs.writeFileSync(outputPath, assContent, 'utf8');
    return outputPath;
  }

  /**
   * Format time for SRT (HH:MM:SS,mmm)
   */
  formatTime(seconds) {
    const date = new Date(seconds * 1000);
    const hours = String(Math.floor(seconds / 3600)).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    const secs = String(date.getUTCSeconds()).padStart(2, '0');
    const ms = String(date.getUTCMilliseconds()).padStart(3, '0');
    
    return `${hours}:${minutes}:${secs},${ms}`;
  }

  /**
   * Format time for ASS (H:MM:SS.cc)
   */
  formatASSTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const centiseconds = Math.round((seconds % 1) * 100);
    
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
  }

  /**
   * Identify interesting segments based on audio analysis
   */
  identifyInterestingSegments(captions, options = {}) {
    const {
      minDuration = 15,
      maxDuration = 60,
      clipCount = 5
    } = options;

    if (!captions || captions.length === 0) {
      return [];
    }

    // Score each potential segment based on various factors
    const segments = [];
    
    for (let i = 0; i < captions.length; i++) {
      let score = 0;
      let endTime = captions[i].end;
      
      // Find optimal end point
      for (let j = i; j < captions.length; j++) {
        const duration = captions[j].end - captions[i].start;
        
        if (duration > maxDuration) break;
        
        // Score based on completeness of thought
        if (captions[j].text.match(/[.!?]$/)) {
          score += 10;
        }
        
        // Prefer segments with more words (more content)
        const wordCount = captions[j].text.split(' ').length;
        score += wordCount;
        
        if (duration >= minDuration) {
          segments.push({
            startIndex: i,
            endIndex: j,
            startTime: captions[i].start,
            endTime: captions[j].end,
            duration: duration,
            score: score,
            text: captions.slice(i, j + 1).map(c => c.text).join(' ')
          });
        }
      }
    }

    // Sort by score and select top segments without overlap
    segments.sort((a, b) => b.score - a.score);
    
    const selectedSegments = [];
    for (const segment of segments) {
      if (selectedSegments.length >= clipCount) break;
      
      // Check for overlap with already selected segments
      const hasOverlap = selectedSegments.some(selected => 
        !(segment.endTime <= selected.startTime || segment.startTime >= selected.endTime)
      );
      
      if (!hasOverlap) {
        selectedSegments.push(segment);
      }
    }

    return selectedSegments.sort((a, b) => a.startTime - b.startTime);
  }
}

module.exports = new WhisperService();
