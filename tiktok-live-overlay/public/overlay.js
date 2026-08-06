// TikTok Live Overlay - Client JavaScript

class TikTokLiveOverlay {
    constructor() {
        this.ws = null;
        this.username = null;
        this.clickCount = 0;
        this.currentGame = null;
        this.interactions = [];
        
        this.init();
    }

    init() {
        this.connectWebSocket();
        this.setupEventListeners();
        this.startDemoMode();
    }

    connectWebSocket() {
        const wsUrl = `ws://localhost:8080`;
        console.log('Connecting to WebSocket:', wsUrl);
        
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
            console.log('Connected to WebSocket server');
        };

        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleServerMessage(data);
            } catch (error) {
                console.error('Error parsing server message:', error);
            }
        };

        this.ws.onclose = () => {
            console.log('Disconnected from WebSocket server');
            setTimeout(() => this.connectWebSocket(), 3000);
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    handleServerMessage(data) {
        console.log('Received:', data.type, data.data);

        switch (data.type) {
            case 'TIKTOK_CONNECTED':
                this.showNotification('Conectat la TikTok Live!', 'success');
                break;

            case 'NEW_CHAT':
                this.addChatMessage(data.data);
                this.addInteraction(`💬 ${data.data.username}: ${data.data.message}`);
                break;

            case 'NEW_GIFT':
                this.showGiftNotification(data.data);
                this.addInteraction(`🎁 ${data.data.username} a trimis ${data.data.giftName}`);
                break;

            case 'NEW_LIKE':
                this.showLikeAnimation();
                break;

            case 'NEW_FOLLOWER':
                this.showFollowerNotification(data.data.username);
                this.addInteraction(`👤 ${data.data.username} te-a urmărit`);
                break;

            case 'NEW_SHARE':
                this.addInteraction(`🔄 ${data.data.username} a distribuit live-ul`);
                break;

            case 'TRIVIA_STARTED':
                this.startTrivia(data.data);
                break;

            case 'POLL_STARTED':
                this.startPoll(data.data);
                break;

            case 'CLICK_GAME_STARTED':
                this.startClickGame(data.data);
                break;

            case 'GAME_ENDED':
                this.endGame(data.data);
                break;

            case 'ANSWER_SUBMITTED':
                this.updateTriviaAnswers(data.data);
                break;

            case 'POLL_VOTE':
                this.updatePollResults(data.data);
                break;

            case 'CLICK_UPDATE':
                this.updateLeaderboard(data.data);
                break;
        }
    }

    // Chat Functions
    addChatMessage(data) {
        const chatMessages = document.getElementById('chat-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message';
        messageDiv.innerHTML = `
            <span class="chat-username">${this.escapeHtml(data.username)}</span>
            <span class="chat-text">${this.escapeHtml(data.message)}</span>
        `;
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Keep only last 50 messages
        while (chatMessages.children.length > 50) {
            chatMessages.removeChild(chatMessages.firstChild);
        }

        // Show chat container if hidden
        document.getElementById('chat-container').classList.remove('hidden');
    }

    // Gift Notification
    showGiftNotification(data) {
        const container = document.getElementById('gift-container');
        const notification = document.createElement('div');
        notification.className = 'gift-notification';
        notification.innerHTML = `
            <div class="gift-username">${this.escapeHtml(data.username)}</div>
            <div class="gift-info">a trimis ${this.escapeHtml(data.giftName)} ${data.diamondCount ? `(${data.diamondCount} diamante)` : ''}</div>
        `;
        
        container.appendChild(notification);

        // Remove after animation
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    // Follower Notification
    showFollowerNotification(username) {
        const notification = document.getElementById('follower-notification');
        document.getElementById('follower-name').textContent = username;
        notification.classList.remove('hidden');

        setTimeout(() => {
            notification.classList.add('hidden');
        }, 3500);
    }

    // Like Animation
    showLikeAnimation() {
        const container = document.getElementById('like-container');
        const heart = document.createElement('div');
        heart.className = 'like-heart';
        heart.textContent = '❤️';
        
        container.appendChild(heart);

        setTimeout(() => {
            heart.remove();
        }, 1500);
    }

    // Trivia Game
    startTrivia(data) {
        this.currentGame = 'trivia';
        const container = document.getElementById('trivia-container');
        document.getElementById('trivia-question').textContent = data.question;
        document.getElementById('trivia-answers').innerHTML = '';
        container.classList.remove('hidden');

        // Demo: Show sample answers
        const answers = ['Răspuns A', 'Răspuns B', 'Răspuns C', 'Răspuns D'];
        answers.forEach((answer, index) => {
            const answerDiv = document.createElement('div');
            answerDiv.className = 'trivia-answer';
            answerDiv.textContent = answer;
            answerDiv.onclick = () => this.submitAnswer(answer);
            document.getElementById('trivia-answers').appendChild(answerDiv);
        });

        // Timer countdown
        let timeLeft = 30;
        const timerInterval = setInterval(() => {
            timeLeft--;
            document.getElementById('trivia-timer').textContent = `Timp rămas: ${timeLeft}s`;
            
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
            }
        }, 1000);
    }

    submitAnswer(answer) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'SUBMIT_ANSWER',
                username: this.username || 'Viewer',
                answer: answer
            }));
        }
    }

    updateTriviaAnswers(data) {
        console.log('Answer submitted:', data);
    }

    // Poll
    startPoll(data) {
        this.currentGame = 'poll';
        const container = document.getElementById('poll-container');
        document.getElementById('poll-question').textContent = data.question;
        const optionsContainer = document.getElementById('poll-options');
        optionsContainer.innerHTML = '';

        data.options.forEach((option, index) => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'poll-option';
            optionDiv.innerHTML = `
                <div class="poll-bar" style="width: 0%"></div>
                <div class="poll-text">${option}</div>
            `;
            optionDiv.onclick = () => this.votePoll(index);
            optionsContainer.appendChild(optionDiv);
        });

        container.classList.remove('hidden');
    }

    votePoll(optionIndex) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'VOTE_POLL',
                username: this.username || 'Viewer',
                option: optionIndex
            }));
        }
    }

    updatePollResults(data) {
        console.log('Poll vote:', data);
        // Update poll visualization here
    }

    // Click Game
    startClickGame(data) {
        this.currentGame = 'clickGame';
        this.clickCount = 0;
        const container = document.getElementById('click-game-container');
        document.getElementById('click-count').textContent = 'Clicks: 0';
        document.getElementById('leaderboard').innerHTML = '';
        container.classList.remove('hidden');

        const starButton = document.getElementById('star-button');
        starButton.onclick = () => this.handleClick();
    }

    handleClick() {
        this.clickCount++;
        document.getElementById('click-count').textContent = `Clicks: ${this.clickCount}`;

        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'CLICK_STAR',
                username: this.username || 'Viewer'
            }));
        }
    }

    updateLeaderboard(data) {
        const leaderboard = document.getElementById('leaderboard');
        const entry = document.createElement('div');
        entry.className = 'leaderboard-entry';
        entry.innerHTML = `
            <span>${this.escapeHtml(data.username)}</span>
            <span>${data.count} click-uri</span>
        `;
        leaderboard.appendChild(entry);
    }

    endGame(data) {
        this.currentGame = null;
        
        // Hide all game containers
        document.querySelectorAll('.game-container').forEach(container => {
            container.classList.add('hidden');
        });

        // Show results
        if (data.results) {
            console.log('Game results:', data.results);
        }
    }

    // Interactions Panel
    addInteraction(text) {
        this.interactions.unshift({ text, timestamp: Date.now() });
        
        // Keep only last 20 interactions
        if (this.interactions.length > 20) {
            this.interactions.pop();
        }

        this.renderInteractions();
    }

    renderInteractions() {
        const list = document.getElementById('interactions-list');
        list.innerHTML = '';

        this.interactions.forEach(interaction => {
            const li = document.createElement('li');
            li.textContent = interaction.text;
            list.appendChild(li);
        });
    }

    // Utility Functions
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, type = 'info') {
        console.log(`[${type}] ${message}`);
    }

    setupEventListeners() {
        // Keyboard shortcuts for streamer control
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey) {
                switch(e.key) {
                    case '1':
                        this.startTriviaDemo();
                        break;
                    case '2':
                        this.startPollDemo();
                        break;
                    case '3':
                        this.startClickGameDemo();
                        break;
                    case '4':
                        this.endGameDemo();
                        break;
                }
            }
        });
    }

    // Demo mode functions (for testing without TikTok connection)
    startDemoMode() {
        console.log('Starting demo mode...');
        
        // Simulate incoming events
        setInterval(() => {
            if (Math.random() > 0.7) {
                this.simulateChat();
            }
        }, 5000);
    }

    simulateChat() {
        const names = ['User123', 'TikTokFan', 'LiveViewer', 'SuperFan', 'CoolUser'];
        const messages = ['Salut!', 'Ce faci?', 'Super live!', '🔥🔥🔥', 'Love it!'];
        
        const randomName = names[Math.floor(Math.random() * names.length)];
        const randomMessage = messages[Math.floor(Math.random() * messages.length)];
        
        this.addChatMessage({
            username: randomName,
            message: randomMessage,
            timestamp: Date.now()
        });
    }

    startTriviaDemo() {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'START_TRIVIA',
                question: 'Care este capitala Franței?'
            }));
        }
    }

    startPollDemo() {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'START_POLL',
                question: 'Care este culoarea ta preferată?',
                options: ['Roșu', 'Albastru', 'Verde', 'Galben']
            }));
        }
    }

    startClickGameDemo() {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'START_CLICK_GAME'
            }));
        }
    }

    endGameDemo() {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'END_GAME'
            }));
        }
    }
}

// Initialize overlay when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.overlay = new TikTokLiveOverlay();
});
