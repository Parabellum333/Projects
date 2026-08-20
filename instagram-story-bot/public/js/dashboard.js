// Dashboard JavaScript

document.addEventListener('DOMContentLoaded', function() {
  // Check button handler
  const checkBtn = document.getElementById('checkBtn');
  if (checkBtn) {
    checkBtn.addEventListener('click', async function() {
      try {
        const response = await fetch('/api/bot/check', { method: 'POST' });
        const result = await response.json();
        
        if (result.success) {
          alert(`Check completed!\nMentions processed: ${result.data.mentions.length}\nReplies processed: ${result.data.replies.length}`);
          location.reload();
        } else {
          alert('Error: ' + result.error);
        }
      } catch (error) {
        alert('Error checking for interactions: ' + error.message);
      }
    });
  }

  // Start bot button handler
  const startBotBtn = document.getElementById('startBotBtn');
  if (startBotBtn) {
    startBotBtn.addEventListener('click', async function() {
      try {
        const response = await fetch('/api/bot/start?interval=60000', { method: 'POST' });
        const result = await response.json();
        
        if (result.success) {
          alert('Auto-response started! The bot will check for new interactions every minute.');
        } else {
          alert('Error: ' + result.error);
        }
      } catch (error) {
        alert('Error starting bot: ' + error.message);
      }
    });
  }

  // Stop bot button handler
  const stopBotBtn = document.getElementById('stopBotBtn');
  if (stopBotBtn) {
    stopBotBtn.addEventListener('click', async function() {
      try {
        const response = await fetch('/api/bot/stop', { method: 'POST' });
        const result = await response.json();
        
        if (result.success) {
          alert('Auto-response stopped!');
        } else {
          alert('Error: ' + result.error);
        }
      } catch (error) {
        alert('Error stopping bot: ' + error.message);
      }
    });
  }

  // Load recent activity
  loadRecentActivity();
});

async function loadRecentActivity() {
  try {
    const response = await fetch('/api/interactions?limit=10');
    const result = await response.json();
    
    if (result.success) {
      const tbody = document.getElementById('recentActivityBody');
      if (tbody) {
        tbody.innerHTML = '';
        result.data.forEach(interaction => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>@${interaction.username}</td>
            <td><span class="badge badge-${interaction.interaction_type}">${interaction.interaction_type}</span></td>
            <td>${interaction.response_sent ? '✅' : '❌'}</td>
            <td>${new Date(interaction.created_at).toLocaleString()}</td>
          `;
          tbody.appendChild(row);
        });
      }
    }
  } catch (error) {
    console.error('Error loading recent activity:', error);
  }
}
