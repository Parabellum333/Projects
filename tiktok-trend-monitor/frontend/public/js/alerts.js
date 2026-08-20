// Alerts JavaScript

document.addEventListener('DOMContentLoaded', function() {
  const alertForm = document.getElementById('alertForm');
  const searchBtn = document.getElementById('searchBtn');
  const searchEmail = document.getElementById('searchEmail');

  // Creare alertă nouă
  if (alertForm) {
    alertForm.addEventListener('submit', async function(e) {
      e.preventDefault();

      const formData = new FormData(alertForm);
      const data = Object.fromEntries(formData.entries());

      try {
        const response = await fetch('/alerts/api/alerts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
          alert(`✅ ${result.message}`);
          window.location.reload();
        } else {
          alert(`❌ Eroare: ${result.error}`);
        }
      } catch (error) {
        alert(`❌ Eroare la crearea alertei: ${error.message}`);
      }
    });
  }

  // Căutare alerte după email
  if (searchBtn && searchEmail) {
    searchBtn.addEventListener('click', function() {
      const email = searchEmail.value.trim();
      if (email) {
        window.location.href = `/alerts?email=${encodeURIComponent(email)}`;
      }
    });
  }
});

// Funcție globală pentru toggle alertă
async function toggleAlert(id, isActive) {
  try {
    const response = await fetch(`/alerts/api/alerts/${id}/toggle`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ is_active: isActive })
    });

    const result = await response.json();

    if (result.success) {
      alert('✅ Status actualizat!');
      window.location.reload();
    } else {
      alert(`❌ Eroare: ${result.error}`);
    }
  } catch (error) {
    alert(`❌ Eroare: ${error.message}`);
  }
}

// Funcție globală pentru ștergere alertă
async function deleteAlert(id) {
  if (!confirm('⚠️ Ești sigur că vrei să ștergi această alertă?')) {
    return;
  }

  try {
    const response = await fetch(`/alerts/api/alerts/${id}`, {
      method: 'DELETE'
    });

    const result = await response.json();

    if (result.success) {
      alert('✅ Alerta a fost ștersă cu succes!');
      window.location.reload();
    } else {
      alert(`❌ Eroare: ${result.error}`);
    }
  } catch (error) {
    alert(`❌ Eroare: ${error.message}`);
  }
}
