const express = require('express');
const WebSocket = require('ws');
const { WebcastPushConnection } = require('tiktok-live-connector');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const WS_PORT = process.env.WS_PORT || 8080;

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Store active connections and game state
let wss = null;
let tiktokClient = null;
let gameState = {
    currentGame: null,
    triviaQuestion: null,
    poll: null,
    scores: {},
    clicks: {}
};

// Initialize WebSocket server
function initWebSocket() {
    wss = new WebSocket.Server({ port: WS_PORT });

    wss.on('connection', (ws) => {
        console.log('Client connected to WebSocket');

        ws.on('message', (message) => {
            try {
                const data = JSON.parse(message);
                handleClientMessage(ws, data);
            } catch (error) {
                console.error('Error parsing message:', error);
            }
        });

        ws.on('close', () => {
            console.log('Client disconnected from WebSocket');
        });
    });

    console.log(`WebSocket server running on ws://localhost:${WS_PORT}`);
}

// Handle messages from clients
function handleClientMessage(ws, data) {
    switch (data.type) {
        case 'START_TRIVIA':
            startTrivia(data.question);
            break;
        case 'START_POLL':
            startPoll(data.question, data.options);
            break;
        case 'START_CLICK_GAME':
            startClickGame();
            break;
        case 'END_GAME':
            endGame();
            break;
        case 'SUBMIT_ANSWER':
            submitAnswer(data.username, data.answer);
            break;
        case 'VOTE_POLL':
            votePoll(data.username, data.option);
            break;
        case 'CLICK_STAR':
            registerClick(data.username);
            break;
    }
}

// TikTok Live Connection
function connectToTikTok(username) {
    if (!username) {
        console.log('No TikTok username provided, running in demo mode');
        return;
    }

    try {
        tiktokClient = new WebcastPushConnection(username);

        tiktokClient.on('connected', (state) => {
            console.log(`Connected to ${username}'s live stream`);
            broadcast({ type: 'TIKTOK_CONNECTED', data: state });
        });

        tiktokClient.on('chat', (data) => {
            console.log(`Chat: ${data.uniqueId}: ${data.comment}`);
            broadcast({
                type: 'NEW_CHAT',
                data: {
                    username: data.uniqueId,
                    message: data.comment,
                    timestamp: Date.now()
                }
            });
        });

        tiktokClient.on('gift', (data) => {
            console.log(`Gift: ${data.uniqueId} sent ${data.giftName}`);
            broadcast({
                type: 'NEW_GIFT',
                data: {
                    username: data.uniqueId,
                    giftName: data.giftName,
                    diamondCount: data.diamondCount,
                    timestamp: Date.now()
                }
            });
        });

        tiktokClient.on('like', (data) => {
            broadcast({
                type: 'NEW_LIKE',
                data: {
                    username: data.uniqueId,
                    likeCount: data.likeCount,
                    timestamp: Date.now()
                }
            });
        });

        tiktokClient.on('follower', (data) => {
            broadcast({
                type: 'NEW_FOLLOWER',
                data: {
                    username: data.uniqueId,
                    timestamp: Date.now()
                }
            });
        });

        tiktokClient.on('share', (data) => {
            broadcast({
                type: 'NEW_SHARE',
                data: {
                    username: data.uniqueId,
                    timestamp: Date.now()
                }
            });
        });

        tiktokClient.connect().catch(err => {
            console.error('Failed to connect to TikTok Live:', err.message);
        });

    } catch (error) {
        console.error('Error creating TikTok connection:', error.message);
    }
}

// Game Functions
function startTrivia(question) {
    gameState.currentGame = 'trivia';
    gameState.triviaQuestion = {
        question: question,
        correctAnswer: null,
        startTime: Date.now(),
        answers: {}
    };
    broadcast({ type: 'TRIVIA_STARTED', data: gameState.triviaQuestion });
}

function startPoll(question, options) {
    gameState.currentGame = 'poll';
    gameState.poll = {
        question: question,
        options: options,
        votes: {},
        startTime: Date.now()
    };
    broadcast({ type: 'POLL_STARTED', data: gameState.poll });
}

function startClickGame() {
    gameState.currentGame = 'clickGame';
    gameState.clicks = {};
    broadcast({ 
        type: 'CLICK_GAME_STARTED',
        data: { 
            message: 'Apasă pe stea cât de repede poți!',
            duration: 30000 // 30 seconds
        }
    });
}

function endGame() {
    const gameResults = {
        game: gameState.currentGame,
        results: null
    };

    if (gameState.currentGame === 'trivia') {
        gameResults.results = gameState.triviaQuestion?.answers;
    } else if (gameState.currentGame === 'poll') {
        gameResults.results = gameState.poll?.votes;
    } else if (gameState.currentGame === 'clickGame') {
        gameResults.results = gameState.clicks;
    }

    gameState.currentGame = null;
    broadcast({ type: 'GAME_ENDED', data: gameResults });
}

function submitAnswer(username, answer) {
    if (gameState.currentGame === 'trivia' && gameState.triviaQuestion) {
        gameState.triviaQuestion.answers[username] = {
            answer: answer,
            timestamp: Date.now()
        };
        broadcast({
            type: 'ANSWER_SUBMITTED',
            data: { username, answer }
        });
    }
}

function votePoll(username, option) {
    if (gameState.currentGame === 'poll' && gameState.poll) {
        if (!gameState.poll.votes[username]) {
            gameState.poll.votes[username] = option;
            broadcast({
                type: 'POLL_VOTE',
                data: { username, option, totalVotes: Object.keys(gameState.poll.votes).length }
            });
        }
    }
}

function registerClick(username) {
    if (gameState.currentGame === 'clickGame') {
        if (!gameState.clicks[username]) {
            gameState.clicks[username] = 0;
        }
        gameState.clicks[username]++;
        
        // Broadcast click count periodically (every 10 clicks to reduce traffic)
        if (gameState.clicks[username] % 10 === 0) {
            broadcast({
                type: 'CLICK_UPDATE',
                data: { username, count: gameState.clicks[username] }
            });
        }
    }
}

// Broadcast to all connected clients
function broadcast(message) {
    if (wss) {
        wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify(message));
            }
        });
    }
}

// API Routes
app.get('/api/game/state', (req, res) => {
    res.json(gameState);
});

app.post('/api/game/trivia/start', (req, res) => {
    const { question } = req.body;
    startTrivia(question);
    res.json({ success: true, message: 'Trivia started' });
});

app.post('/api/game/poll/start', (req, res) => {
    const { question, options } = req.body;
    startPoll(question, options);
    res.json({ success: true, message: 'Poll started' });
});

app.post('/api/game/click/start', (req, res) => {
    startClickGame();
    res.json({ success: true, message: 'Click game started' });
});

app.post('/api/game/end', (req, res) => {
    endGame();
    res.json({ success: true, message: 'Game ended' });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    initWebSocket();
    
    // Connect to TikTok Live if username is provided
    const tiktokUsername = process.env.TIKTOK_USERNAME;
    if (tiktokUsername) {
        connectToTikTok(tiktokUsername);
    }
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('Shutting down...');
    if (tiktokClient) {
        tiktokClient.disconnect();
    }
    if (wss) {
        wss.close();
    }
    process.exit(0);
});
