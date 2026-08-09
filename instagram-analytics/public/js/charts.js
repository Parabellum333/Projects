// Fișier JavaScript pentru grafice Chart.js
// Acest fișier poate fi folosit pentru funcționalități suplimentare de grafice

// Funcție utilitară pentru formatarea numerelor
function formatNumber(num) {
  return new Intl.NumberFormat('ro-RO').format(num);
}

// Funcție pentru formatarea datelor
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
}

// Configurări comune pentru grafice
const commonChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
      labels: {
        font: {
          family: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }
      }
    },
    tooltip: {
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      padding: 12,
      titleFont: {
        size: 14
      },
      bodyFont: {
        size: 13
      },
      callbacks: {
        label: function(context) {
          let label = context.dataset.label || '';
          if (label) {
            label += ': ';
          }
          if (context.parsed.y !== null) {
            label += formatNumber(context.parsed.y);
          }
          return label;
        }
      }
    }
  },
  scales: {
    y: {
      beginAtZero: true,
      grid: {
        color: 'rgba(0, 0, 0, 0.05)'
      },
      ticks: {
        callback: function(value) {
          return formatNumber(value);
        }
      }
    },
    x: {
      grid: {
        display: false
      }
    }
  }
};

// Exportă funcții și configurări pentru utilizare în alte fișiere
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    formatNumber,
    formatDate,
    commonChartOptions
  };
}

console.log('Chart.js helpers loaded successfully');
