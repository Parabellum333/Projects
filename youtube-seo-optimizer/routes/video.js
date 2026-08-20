const express = require('express');
const axios = require('axios');
const OpenAI = require('openai');
const { google } = require('googleapis');
const router = express.Router();
const { getDatabase } = require('../models/database');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// Extract video ID from URL
function extractVideoId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

// Get video details from YouTube API
async function getVideoDetails(videoId, accessToken) {
    const youtube = google.youtube({
        version: 'v3',
        auth: accessToken || process.env.YOUTUBE_API_KEY
    });

    const response = await youtube.videos.list({
        part: 'snippet,statistics,contentDetails',
        id: videoId
    });

    if (!response.data.items || response.data.items.length === 0) {
        throw new Error('Video not found');
    }

    return response.data.items[0];
}

// Search for similar videos (competitors)
async function searchSimilarVideos(query, maxResults = 3) {
    const youtube = google.youtube({
        version: 'v3',
        auth: process.env.YOUTUBE_API_KEY
    });

    const response = await youtube.search.list({
        part: 'snippet',
        q: query,
        type: 'video',
        maxResults: maxResults + 1, // +1 to exclude the original video
        order: 'relevance'
    });

    return response.data.items || [];
}

// Generate SEO optimizations using OpenAI
async function generateSEOOptimizations(title, description, tags, competitors) {
    const competitorTitles = competitors.map(c => c.snippet.title).join('\n');
    
    const prompt = `You are a YouTube SEO expert. Analyze this video and provide optimized metadata:

Current Title: ${title}
Current Description: ${description}
Current Tags: ${tags.join(', ')}

Top 3 Competitor Videos:
${competitorTitles}

Provide the following in JSON format:
{
    "optimized_titles": ["title1", "title2", "title3"],
    "optimized_descriptions": ["description1", "description2"],
    "suggested_tags": ["tag1", "tag2", ... at least 20 tags],
    "analysis": "Brief analysis of current SEO and recommendations"
}

Make titles compelling with keywords, descriptions detailed (500+ characters), and tags relevant.`;

    const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
            { role: 'system', content: 'You are a YouTube SEO optimization expert. Always respond with valid JSON.' },
            { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 2000
    });

    try {
        const content = completion.choices[0].message.content;
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        const jsonStr = jsonMatch ? jsonMatch[0] : content;
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error('Error parsing OpenAI response:', error);
        throw new Error('Failed to parse AI response');
    }
}

// Main optimization endpoint
router.post('/optimize', async (req, res) => {
    try {
        const { videoUrl } = req.body;
        
        if (!videoUrl) {
            return res.status(400).json({ error: 'Video URL is required' });
        }

        const videoId = extractVideoId(videoUrl);
        if (!videoId) {
            return res.status(400).json({ error: 'Invalid YouTube URL' });
        }

        // Get video details
        const accessToken = req.user?.accessToken || process.env.YOUTUBE_API_KEY;
        const videoData = await getVideoDetails(videoId, accessToken);
        
        const snippet = videoData.snippet;
        const title = snippet.title;
        const description = snippet.description;
        const tags = snippet.tags || [];

        // Search for competitors
        const competitors = await searchSimilarVideos(title);
        
        // Filter out the original video from competitors
        const filteredCompetitors = competitors.filter(c => c.id.videoId !== videoId);

        // Generate optimizations
        const optimizations = await generateSEOOptimizations(title, description, tags, filteredCompetitors);

        // Save to database
        const db = getDatabase();
        
        // Save search history
        const historyStmt = db.prepare(`
            INSERT INTO search_history (video_id, video_title, video_url, user_id)
            VALUES (?, ?, ?, ?)
        `);
        historyStmt.run(
            videoId,
            title,
            videoUrl,
            req.user?.profile?.id || null
        );

        // Update search count stat
        try {
            const upsertStat = db.prepare(`
                INSERT OR REPLACE INTO admin_stats (metric_name, metric_value, updated_at)
                VALUES ('total_searches', 
                    COALESCE((SELECT metric_value FROM admin_stats WHERE metric_name = 'total_searches'), 0) + 1,
                    CURRENT_TIMESTAMP)
            `);
            upsertStat.run();
        } catch (err) {
            console.error('Error updating stats:', err);
        }

        // Save optimization result
        const optStmt = db.prepare(`
            INSERT INTO optimizations (video_id, original_title, optimized_titles, optimized_descriptions, suggested_tags, competitor_analysis)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
        optStmt.run(
            videoId,
            title,
            JSON.stringify(optimizations.optimized_titles),
            JSON.stringify(optimizations.optimized_descriptions),
            JSON.stringify(optimizations.suggested_tags),
            JSON.stringify(filteredCompetitors.slice(0, 3))
        );

        // Prepare response
        res.json({
            success: true,
            videoData: {
                id: videoId,
                title: title,
                description: description,
                tags: tags,
                thumbnail: snippet.thumbnails.high?.url || snippet.thumbnails.default?.url,
                statistics: videoData.statistics
            },
            optimizations: optimizations,
            competitors: filteredCompetitors.slice(0, 3).map(c => ({
                id: c.id.videoId,
                title: c.snippet.title,
                channelTitle: c.snippet.channelTitle,
                thumbnail: c.snippet.thumbnails.default?.url,
                publishedAt: c.snippet.publishedAt
            }))
        });

    } catch (error) {
        console.error('Optimization error:', error);
        res.status(500).json({ 
            error: error.message || 'Failed to optimize video',
            details: error.response?.data || error.toString()
        });
    }
});

// Get search history
router.get('/history', (req, res) => {
    try {
        const db = getDatabase();
        const userId = req.user?.profile?.id;
        
        let query;
        let params;
        
        if (userId) {
            query = 'SELECT * FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 20';
            params = [userId];
        } else {
            query = 'SELECT * FROM search_history ORDER BY created_at DESC LIMIT 20';
            params = [];
        }
        
        const history = db.prepare(query).all(...params);
        res.json({ success: true, history });
    } catch (error) {
        console.error('History error:', error);
        res.status(500).json({ error: 'Failed to retrieve history' });
    }
});

module.exports = router;
