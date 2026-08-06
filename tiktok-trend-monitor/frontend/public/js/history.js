// History JavaScript

document.addEventListener('DOMContentLoaded', function() {
  const historyForm = document.getElementById('historyForm');

  if (historyForm) {
    historyForm.addEventListener('submit', function(e) {
      // Formularul se va submita normal cu parametrii
    });
  }

  // Inițializează graficul dacă există date
  if (window.historyData && window.historyData.length > 0) {
    initChart(window.historyData);
  }
});

function initChart(historyData) {
  const ctx = document.getElementById('trendChart').getContext('2d');
  
  // Pregătește datele pentru grafic
  const labels = historyData.map(h => {
    const date = new Date(h.recorded_at);
    return date.toLocaleDateString('ro-RO', { 
      day: '2-digit', 
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  });

  const viewsData = historyData.map(h => h.views);
  const likesData = historyData.map(h => h.likes);
  const scoreData = historyData.map(h => h.trend_score);

  // Creează graficul
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels.reverse(), // Cele mai recente la dreapta
      datasets: [
        {
          label: 'Vizualizări',
          data: viewsData.reverse(),
          borderColor: '#fe2c55',
          backgroundColor: 'rgba(254, 44, 85, 0.1)',
          yAxisID: 'y',
          tension: 0.4,
          fill: true
        },
        {
          label: 'Like-uri',
          data: likesData.reverse(),
          borderColor: '#25f4ee',
          backgroundColor: 'rgba(37, 244, 238, 0.1)',
          yAxisID: 'y',
          tension: 0.4,
          fill: false
        },
        {
          label: 'Scor Trend',
          data: scoreData.reverse(),
          borderColor: '#ffd700',
          backgroundColor: 'rgba(255, 215, 0, 0.1)',
          yAxisID: 'y1',
          tension: 0.4,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: '#ffffff'
          }
        },
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: '#fe2c55',
          borderWidth: 1
        }
      },
      scales: {
        x: {
          ticks: {
            color: '#b0b0b0',
            maxRotation: 45,
            minRotation: 45
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.1)'
          }
        },
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          ticks: {
            color: '#b0b0b0',
            callback: function(value) {
              if (value >= 1000000) {
                return (value / 1000000).toFixed(1) + 'M';
              }
              if (value >= 1000) {
                return (value / 1000).toFixed(0) + 'K';
              }
              return value;
            }
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.1)'
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          min: 0,
          max: 100,
          ticks: {
            color: '#ffd700',
            callback: function(value) {
              return value + '%';
            }
          },
          grid: {
            drawOnChartArea: false,
            color: 'rgba(255, 255, 255, 0.1)'
          }
        }
      }
    }
  });
}
