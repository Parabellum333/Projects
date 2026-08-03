/**
 * JavaScript pentru dashboard-ul admin
 */

// Gestionare formular configurare
document.addEventListener('DOMContentLoaded', function() {
  const configForm = document.getElementById('configForm');
  
  if (configForm) {
    configForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      // Colectăm datele din formular
      const formData = new FormData(configForm);
      const data = {
        title: formData.get('title'),
        subtitle: formData.get('subtitle'),
        timerMinutes: formData.get('timerMinutes'),
        productIds: formData.getAll('productIds')
      };
      
      // Validare simplă
      if (!data.title || !data.subtitle || !data.timerMinutes) {
        alert('Te rugăm să completezi toate câmpurile obligatorii');
        return;
      }
      
      // Limităm la 3 produse
      if (data.productIds.length > 3) {
        alert('Poți selecta maximum 3 produse recomandate');
        data.productIds = data.productIds.slice(0, 3);
      }
      
      try {
        const response = await fetch('/admin/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
          alert('✅ Configurația a fost salvată cu succes!');
        } else {
          alert('❌ Eroare: ' + (result.error || 'Eroare necunoscută'));
        }
      } catch (error) {
        console.error('Eroare:', error);
        alert('❌ Eroare la salvarea configurației. Te rugăm să încerci din nou.');
      }
    });
  }
});

// Funcție pentru resetarea statisticilor
async function resetStats() {
  if (!confirm('Ești sigur că vrei să resetezi toate statisticile? Această acțiune nu poate fi anulată.')) {
    return;
  }
  
  try {
    const response = await fetch('/admin/stats/reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    const result = await response.json();
    
    if (result.success) {
      alert('📊 Statisticile au fost resetate cu succes!');
      location.reload();
    } else {
      alert('❌ Eroare: ' + (result.error || 'Eroare necunoscută'));
    }
  } catch (error) {
    console.error('Eroare:', error);
    alert('❌ Eroare la resetarea statisticilor');
  }
}

// Selectare multiplă îmbunătățită pentru produse
const productSelect = document.getElementById('productIds');
if (productSelect) {
  productSelect.addEventListener('change', function() {
    const selectedOptions = Array.from(this.selectedOptions);
    
    if (selectedOptions.length > 3) {
      alert('Poți selecta maximum 3 produse recomandate');
      // Deselectăm ultima opțiune selectată
      selectedOptions[selectedOptions.length - 1].selected = false;
      this.value = selectedOptions.slice(0, 3).map(opt => opt.value);
    }
  });
}
