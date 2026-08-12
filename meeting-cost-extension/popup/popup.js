// Meeting Cost Calculator - Popup Script

document.addEventListener('DOMContentLoaded', () => {
  // Tab navigation
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = tab.dataset.tab;
      
      // Update active tab
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      // Show corresponding content
      tabContents.forEach(content => {
        content.classList.remove('active');
        if (content.id === tabId) {
          content.classList.add('active');
        }
      });
      
      // Load data for history tab
      if (tabId === 'history') {
        loadHistory();
      }
    });
  });

  // Load saved settings
  loadSettings();
  
  // Load stats
  loadStats();

  // Save settings button
  document.getElementById('saveSettings').addEventListener('click', saveSettings);

  // Export data button
  document.getElementById('exportData').addEventListener('click', exportData);

  // Clear history button
  document.getElementById('clearHistory').addEventListener('click', clearHistory);
});

// Load settings from storage
async function loadSettings() {
  try {
    const result = await chrome.storage.local.get([
      'hourlyRate',
      'annualSalary',
      'currency'
    ]);

    if (result.hourlyRate) {
      document.getElementById('hourlyRate').value = result.hourlyRate;
    }
    
    if (result.annualSalary) {
      document.getElementById('annualSalary').value = result.annualSalary;
    }
    
    if (result.currency) {
      document.getElementById('currency').value = result.currency;
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

// Save settings
async function saveSettings() {
  const hourlyRate = parseFloat(document.getElementById('hourlyRate').value);
  const annualSalary = parseFloat(document.getElementById('annualSalary').value);
  const currency = document.getElementById('currency').value;

  if (!hourlyRate && !annualSalary) {
    alert('Please enter either an hourly rate or annual salary');
    return;
  }

  // Calculate hourly rate from annual salary if not provided
  let finalHourlyRate = hourlyRate;
  if (!finalHourlyRate && annualSalary) {
    // Assuming 2080 working hours per year (40 hours/week * 52 weeks)
    finalHourlyRate = annualSalary / 2080;
  }

  try {
    await chrome.storage.local.set({
      hourlyRate: finalHourlyRate,
      annualSalary: annualSalary || 0,
      currency: currency
    });

    // Show success message
    const btn = document.getElementById('saveSettings');
    const originalText = btn.textContent;
    btn.textContent = 'Saved!';
    btn.style.background = 'linear-gradient(135deg, #00ff88 0%, #00cc6a 100%)';
    
    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.background = '';
    }, 2000);

    console.log('Settings saved:', { hourlyRate: finalHourlyRate, currency });
  } catch (error) {
    console.error('Error saving settings:', error);
    alert('Error saving settings. Please try again.');
  }
}

// Load meeting history
async function loadHistory() {
  try {
    const result = await chrome.storage.local.get(['meetingHistory']);
    const history = result.meetingHistory || [];
    
    const historyList = document.getElementById('historyList');
    
    if (history.length === 0) {
      historyList.innerHTML = '<div class="empty-state">No meetings recorded yet</div>';
      return;
    }

    // Sort by most recent first
    const sortedHistory = [...history].sort((a, b) => b.id - a.id);
    
    // Show last 20 meetings
    const recentMeetings = sortedHistory.slice(0, 20);
    
    const symbols = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'RON': 'lei'
    };

    historyList.innerHTML = recentMeetings.map(meeting => `
      <div class="history-item">
        <span class="platform ${meeting.platform}">${meeting.platform}</span>
        <div class="details">
          <span>${new Date(meeting.timestamp).toLocaleDateString()} • ${meeting.duration} min • ${meeting.participants} ppl</span>
          <span class="cost">${symbols[meeting.currency] || '$'}${meeting.totalCost.toFixed(2)}</span>
        </div>
      </div>
    `).join('');

  } catch (error) {
    console.error('Error loading history:', error);
    document.getElementById('historyList').innerHTML = 
      '<div class="empty-state">Error loading history</div>';
  }
}

// Load stats
async function loadStats() {
  try {
    const result = await chrome.storage.local.get(['meetingHistory', 'currency']);
    const history = result.meetingHistory || [];
    const currency = result.currency || 'USD';
    
    const totalMeetings = history.length;
    const totalCost = history.reduce((sum, m) => sum + (m.totalCost || 0), 0);
    
    const symbols = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'RON': 'lei'
    };

    document.getElementById('totalMeetings').textContent = totalMeetings;
    document.getElementById('totalCost').textContent = `${symbols[currency] || '$'}${totalCost.toFixed(0)}`;
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Export data
async function exportData() {
  const period = document.getElementById('exportPeriod').value;
  const format = document.getElementById('exportFormat').value;

  try {
    const result = await chrome.storage.local.get(['meetingHistory', 'currency']);
    let history = result.meetingHistory || [];
    const currency = result.currency || 'USD';

    // Filter by period
    const now = Date.now();
    const periods = {
      'week': 7 * 24 * 60 * 60 * 1000,
      'month': 30 * 24 * 60 * 60 * 1000
    };

    if (period !== 'all') {
      const cutoff = now - periods[period];
      history = history.filter(m => m.id > cutoff);
    }

    if (history.length === 0) {
      alert('No meetings to export for the selected period');
      return;
    }

    let content, mimeType, extension;

    if (format === 'json') {
      content = JSON.stringify(history, null, 2);
      mimeType = 'application/json';
      extension = 'json';
    } else {
      // CSV format
      const headers = ['ID,Platform,Start Time,End Time,Duration (min),Participants,Total Cost,Cost/Participant,Date'];
      const symbols = { 'USD': '$', 'EUR': '€', 'GBP': '£', 'RON': 'lei' };
      const symbol = symbols[currency] || '$';
      
      const rows = history.map(m => 
        `${m.id},${m.platform},${m.startTime},${m.endTime},${m.duration},${m.participants},${symbol}${m.totalCost.toFixed(2)},${symbol}${m.costPerParticipant.toFixed(2)},${m.timestamp}`
      );
      
      content = [headers, ...rows].join('\n');
      mimeType = 'text/csv';
      extension = 'csv';
    }

    // Create download
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-cost-report-${period}-${new Date().toISOString().split('T')[0]}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log('Data exported successfully');
  } catch (error) {
    console.error('Error exporting data:', error);
    alert('Error exporting data. Please try again.');
  }
}

// Clear history
async function clearHistory() {
  if (!confirm('Are you sure you want to clear all meeting history? This cannot be undone.')) {
    return;
  }

  try {
    await chrome.storage.local.set({ meetingHistory: [] });
    loadStats();
    loadHistory();
    console.log('History cleared');
  } catch (error) {
    console.error('Error clearing history:', error);
    alert('Error clearing history. Please try again.');
  }
}
