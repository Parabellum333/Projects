// Dashboard JavaScript

// Filtre formular
document.addEventListener('DOMContentLoaded', function() {
  const filterForm = document.getElementById('filterForm');
  const syncBtn = document.getElementById('syncBtn');

  if (filterForm) {
    filterForm.addEventListener('submit', function(e) {
      // Formularul se va submita normal cu parametrii de filtrare
    });
  }

  if (syncBtn) {
    syncBtn.addEventListener('click', async function() {
      const originalText = this.textContent;
      this.textContent = '⏳ Se sincronizează...';
      this.disabled = true;

      try {
        const response = await fetch('/dashboard/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ country: 'US' })
        });

        const result = await response.json();

        if (result.success) {
          alert(`✅ ${result.message}`);
          window.location.reload();
        } else {
          alert(`❌ Eroare: ${result.error}`);
        }
      } catch (error) {
        alert(`❌ Eroare la sincronizare: ${error.message}`);
      } finally {
        this.textContent = originalText;
        this.disabled = false;
      }
    });
  }
});

// Funcție pentru formatarea numerelor
function formatNumber(num) {
  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(2) + 'B';
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(2) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

// Auto-refresh la fiecare 5 minute
setInterval(function() {
  // Opțional: reîmprospătare automată a datelor
  console.log('Verificare actualizări...');
}, 300000);
