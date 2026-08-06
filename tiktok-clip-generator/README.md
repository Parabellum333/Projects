# TikTok Clip Generator

Transform long videos into viral TikTok clips with AI-powered features including automatic captions, background music, and effects.

![TikTok Clip Generator](https://img.shields.io/badge/version-1.0.0-blue)
![Node.js](https://img.shields.io/badge/node-%3E%3D16-green)
![License](https://img.shields.io/badge/license-MIT-yellow)

## 🎬 Features

- **Multiple Input Sources**: Upload local videos or download from YouTube
- **AI-Powered Transcription**: Automatic speech-to-text using OpenAI Whisper
- **Smart Clip Detection**: Identifies interesting segments based on audio analysis
- **Auto-Captions**: Generate styled subtitles for each clip
- **Background Music**: Add royalty-free music from your library
- **Video Effects**: Apply brightness, contrast, saturation, vignette, and more
- **Transitions**: Smooth fade, wipe, and slide transitions between clips
- **TikTok Format**: Automatically converts to 9:16 vertical format (1080x1920)
- **Web Interface**: Beautiful, responsive UI for easy use
- **REST API**: Full API access for programmatic use

## 📁 Project Structure

```
tiktok-clip-generator/
├── src/
│   ├── index.js              # Express server entry point
│   ├── models/
│   │   ├── database.js       # SQLite database setup
│   │   ├── video.js          # Video model
│   │   └── clip.js           # Clip model
│   ├── routes/
│   │   ├── video.js          # Video upload/download routes
│   │   ├── clip.js           # Clip generation routes
│   │   └── music.js          # Music library routes
│   ├── services/
│   │   ├── whisperService.js # OpenAI Whisper integration
│   │   ├── videoProcessor.js # FFmpeg video processing
│   │   └── clipGenerator.js  # Main clip generation logic
│   └── utils/                # Utility functions
├── public/
│   ├── index.html            # Web interface
│   ├── css/
│   │   └── styles.css        # Stylesheet
│   └── js/
│       └── app.js            # Frontend JavaScript
├── uploads/                  # Uploaded videos
├── output/                   # Generated clips
├── temp/                     # Temporary processing files
├── music_library/            # Background music tracks
├── data/                     # SQLite database
├── package.json
├── .env.example
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 16.x
- **FFmpeg** installed and in PATH
- **OpenAI API Key** (for Whisper transcription)

### Installation

1. **Clone the repository**
```bash
cd tiktok-clip-generator
```

2. **Install dependencies**
```bash
npm install
```

3. **Install FFmpeg**

**Ubuntu/Debian:**
```bash
sudo apt update && sudo apt install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

**Windows:**
Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH

4. **Configure environment**
```bash
cp .env.example .env
```

Edit `.env` and add your OpenAI API key:
```env
OPENAI_API_KEY=your_actual_api_key_here
PORT=3000
NODE_ENV=development
```

5. **Add background music (optional)**

Place MP3/WAV files in the `music_library/` directory.

6. **Start the server**
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

7. **Open the web interface**

Navigate to `http://localhost:3000`

## 📖 Usage

### Web Interface

1. **Upload a Video**
   - Click "Upload File" tab and select a video, OR
   - Click "YouTube URL" tab and paste a YouTube link

2. **Configure Clips**
   - Set number of clips (1-10)
   - Adjust min/max duration (15-60 seconds recommended)
   - Enable/disable background music
   - Select effects (brightness, contrast, etc.)
   - Choose transition type

3. **Generate Clips**
   - Click "Generate Clips"
   - Wait for processing (may take several minutes)
   - Download your clips!

### API Endpoints

#### Videos

```bash
# Upload video file
POST /api/video/upload
Content-Type: multipart/form-data
Body: video (file), title (string)

# Download from YouTube
POST /api/video/youtube
Content-Type: application/json
Body: { "url": "https://youtube.com/watch?v=...", "title": "My Video" }

# Get all videos
GET /api/video

# Get video by ID
GET /api/video/:id

# Delete video
DELETE /api/video/:id
```

#### Clips

```bash
# Generate clips from video
POST /api/clip/generate/:videoId
Content-Type: application/json
Body: {
  "clipCount": 5,
  "minDuration": 15,
  "maxDuration": 60,
  "addMusic": true,
  "musicTrack": "track.mp3",
  "effects": [{"type": "brightness", "value": 0.1}],
  "transition": "fade"
}

# Get all clips
GET /api/clip

# Get clips for specific video
GET /api/clip/video/:videoId

# Get clip by ID
GET /api/clip/:id

# Export/download clip
GET /api/clip/:id/download

# Delete clip
DELETE /api/clip/:id
```

#### Music

```bash
# Get available music tracks
GET /api/music

# Delete music track
DELETE /api/music/:trackId
```

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key for Whisper | Required |
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `DATABASE_PATH` | SQLite database path | ./data/clips.db |
| `MAX_FILE_SIZE` | Max upload size (bytes) | 524288000 |
| `MIN_CLIP_DURATION` | Minimum clip duration (sec) | 15 |
| `MAX_CLIP_DURATION` | Maximum clip duration (sec) | 60 |
| `DEFAULT_CLIP_COUNT` | Default number of clips | 5 |
| `OUTPUT_RESOLUTION` | Output resolution | 1080x1920 |
| `OUTPUT_FPS` | Output FPS | 30 |

## 🎨 Effects Available

- **brightness**: Adjust video brightness (-1 to 1)
- **contrast**: Adjust contrast (0 to 2)
- **saturation**: Adjust color saturation (0 to 2)
- **vignette**: Add vignette effect
- **blur**: Apply blur effect
- **sharpen**: Sharpen the image
- **zoom**: Slow zoom effect
- **speed**: Change playback speed

## 🎵 Music Library

Add your own royalty-free music files to `music_library/`:
- Supported formats: MP3, WAV, OGG, M4A
- Files are automatically detected on server start
- Music is mixed at 30% volume by default

## 🔧 Technical Details

### How It Works

1. **Video Input**: Accepts uploaded files or YouTube downloads
2. **Audio Extraction**: Extracts audio track for transcription
3. **Whisper Transcription**: Uses OpenAI Whisper API for speech-to-text
4. **Segment Detection**: Analyzes transcribed text to find engaging segments
5. **Clip Extraction**: Uses FFmpeg to extract video segments
6. **Caption Generation**: Creates ASS subtitle files with styling
7. **Effects Processing**: Applies selected video effects
8. **Music Mixing**: Adds background music with proper volume levels
9. **Format Conversion**: Converts to TikTok's 9:16 vertical format
10. **Export**: Saves final clips as MP4 files

### Database Schema

- **videos**: Stores uploaded/downloaded video metadata
- **clips**: Stores generated clip information and settings
- **music_tracks**: Catalogs available background music
- **processing_jobs**: Tracks background processing status

## 🐛 Troubleshooting

### Common Issues

**FFmpeg not found:**
```bash
# Verify installation
ffmpeg -version

# If not found, install FFmpeg (see Installation section)
```

**OpenAI API errors:**
- Verify your API key in `.env`
- Check API quota and billing
- Ensure network connectivity

**Video processing fails:**
- Check input video format compatibility
- Ensure sufficient disk space
- Verify FFmpeg codecs are available

**Upload size limits:**
- Adjust `MAX_FILE_SIZE` in `.env`
- Check server storage capacity

## 📝 API Response Format

All API responses follow this format:

**Success:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully"
}
```

**Error:**
```json
{
  "success": false,
  "error": "Error description",
  "message": "Detailed error message"
}
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚠️ Disclaimer

- This tool is for creating content you have rights to use
- Respect copyright and licensing when using YouTube videos
- OpenAI API usage incurs costs based on transcription length
- Ensure compliance with TikTok's terms of service

## 🙏 Acknowledgments

- [OpenAI Whisper](https://openai.com/research/whisper) for transcription
- [FFmpeg](https://ffmpeg.org/) for video processing
- [Express.js](https://expressjs.com/) for the web framework
- [ytdl-core](https://github.com/fent/node-ytdl-core) for YouTube downloads

## 📞 Support

For issues and questions:
- Open an issue on GitHub
- Check existing documentation
- Review troubleshooting section

---

Made with ❤️ for content creators
