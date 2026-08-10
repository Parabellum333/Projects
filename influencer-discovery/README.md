# Influencer Discovery App

A web application for discovering and managing influencers on YouTube and TikTok. Built with Node.js, Express, EJS, and SQLite.

## Features

- 🔍 **Search Influencers**: Find influencers on YouTube and TikTok
- 🎯 **Advanced Filtering**: Filter by followers, niche, and country
- 📊 **Fit Score Calculation**: AI-powered scoring to measure influencer-campaign match
- ✉️ **Outreach Messages**: Generate personalized outreach messages using OpenAI
- 📈 **Dashboard**: Track searches, fit scores, and outreach history

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: EJS templates + CSS
- **Database**: SQLite (better-sqlite3)
- **APIs**: YouTube Data API, TikTok API, OpenAI API

## Project Structure

```
influencer-discovery/
├── app.js                 # Main application entry point
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── database/
│   └── init.js           # Database initialization
├── models/
│   ├── Influencer.js     # Influencer model
│   ├── Search.js         # Search history model
│   ├── OutreachMessage.js # Outreach messages model
│   └── FitScore.js       # Fit scores model
├── routes/
│   ├── search.js         # Search routes
│   ├── influencers.js    # Influencer detail routes
│   ├── outreach.js       # Outreach message routes
│   └── dashboard.js      # Dashboard routes
├── services/
│   ├── YouTubeService.js # YouTube API integration
│   ├── TikTokService.js  # TikTok API integration
│   └── OpenAIService.js  # OpenAI API integration
├── views/
│   ├── layout.ejs        # Base layout template
│   ├── dashboard.ejs     # Dashboard page
│   ├── search.ejs        # Search page
│   ├── influencer.ejs    # Influencer detail page
│   ├── error.ejs         # Error page
│   ├── outreach/
│   │   └── index.ejs     # Outreach messages list
│   └── dashboard/
│       └── searches.ejs  # Search history page
└── public/
    ├── css/
    │   └── style.css     # Application styles
    └── js/
        └── main.js       # Client-side JavaScript
```

## Installation

1. **Clone the repository** (or copy the project folder)

2. **Install dependencies**:
   ```bash
   cd influencer-discovery
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your API keys:
   ```
   YOUTUBE_API_KEY=your_youtube_api_key
   TIKTOK_CLIENT_KEY=your_tiktok_client_key
   TIKTOK_CLIENT_SECRET=your_tiktok_client_secret
   OPENAI_API_KEY=your_openai_api_key
   PORT=3000
   SESSION_SECRET=your_session_secret
   DATABASE_PATH=./database/influencers.db
   ```

4. **Initialize the database**:
   The database will be automatically initialized when you start the app.

5. **Start the application**:
   ```bash
   npm start
   ```

   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

6. **Open in browser**:
   Navigate to `http://localhost:3000`

## API Keys Setup

### YouTube Data API
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable YouTube Data API v3
4. Create credentials (API Key)
5. Copy the API key to your `.env` file

### TikTok API
1. Go to [TikTok Developers](https://developers.tiktok.com/)
2. Create a developer account
3. Register your app
4. Get client key and secret
5. Note: TikTok's public API has limited access. The app includes mock data for demonstration.

### OpenAI API
1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Sign up or log in
3. Create a new API key
4. Copy the API key to your `.env` file

## Usage Guide

### Searching for Influencers
1. Navigate to the Search page
2. Enter a search query (e.g., "fitness", "tech")
3. Select platform (YouTube, TikTok, or All)
4. Apply filters (niche, country, follower range)
5. Click "Search Influencers"

### Calculating Fit Score
1. From search results, click "Calculate Fit" on an influencer card
2. Enter your campaign criteria
3. The AI will calculate a score (0-100) with breakdown

### Generating Outreach Messages
1. View an influencer's detail page
2. Enter campaign details
3. Click "Generate Message with AI"
4. Review, save, or copy the generated message

### Dashboard
- View total influencers by platform
- See recent searches
- Check best fit scores
- Access outreach message history

## Database Schema

### influencers
- id, platform, username, display_name
- followers, niche, country, email
- profile_url, avatar_url
- engagement_rate, avg_views
- created_at, updated_at

### searches
- id, query, platform, filters
- results_count, created_at

### outreach_messages
- id, influencer_id, message
- status (draft/sent), sent_at, created_at

### fit_scores
- id, influencer_id, campaign_criteria
- fit_score, score_breakdown, created_at

## Customization

### Adding New Niches
Niches are automatically populated from influencer data. You can also manually add them in the database.

### Styling
Modify `public/css/style.css` to customize colors, fonts, and layout.

### Adding New Routes
Create a new file in `routes/` and register it in `app.js`.

## Troubleshooting

### YouTube API Quota Exceeded
- YouTube API has daily quota limits
- Consider caching results
- Apply for higher quota if needed

### TikTok API Not Working
- TikTok's public API requires business approval
- The app uses mock data for demonstration
- For production, consider third-party services

### OpenAI API Errors
- Check your API key is valid
- Ensure you have credits in your OpenAI account
- The app falls back to templates if API fails

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues or questions, please open an issue in the repository.
