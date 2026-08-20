// Tab Navigation
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tabId = btn.getAttribute('data-tab');
    
    // Remove active class from all tabs and contents
    tabBtns.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));
    
    // Add active class to clicked tab
    btn.classList.add('active');
    document.getElementById(`${tabId}-tab`).classList.add('active');
  });
});

// Complete Code Form
document.getElementById('complete-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const prompt = document.getElementById('complete-prompt').value;
  const language = document.getElementById('complete-language').value;
  const existingCode = document.getElementById('complete-existing').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
  setLoading(submitBtn, true);
  
  try {
    const response = await fetch('/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, language, existingCode })
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      document.getElementById('complete-output').textContent = data.code;
      document.getElementById('complete-result').style.display = 'block';
    } else {
      alert('Eroare: ' + (data.error || 'Ceva nu a funcționat'));
    }
  } catch (error) {
    alert('Eroare de conexiune: ' + error.message);
  } finally {
    setLoading(submitBtn, false);
  }
});

// Debug Code Form
document.getElementById('debug-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const code = document.getElementById('debug-code').value;
  const language = document.getElementById('debug-language').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
  setLoading(submitBtn, true);
  
  try {
    const response = await fetch('/debug', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language })
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      document.getElementById('debug-errors').textContent = data.errors;
      document.getElementById('debug-output').textContent = data.correctedCode;
      document.getElementById('debug-result').style.display = 'block';
    } else {
      alert('Eroare: ' + (data.error || 'Ceva nu a funcționat'));
    }
  } catch (error) {
    alert('Eroare de conexiune: ' + error.message);
  } finally {
    setLoading(submitBtn, false);
  }
});

// Explain Code Form
document.getElementById('explain-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const code = document.getElementById('explain-code').value;
  const language = document.getElementById('explain-language').value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  
  setLoading(submitBtn, true);
  
  try {
    const response = await fetch('/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language })
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      document.getElementById('explain-output').textContent = data.explanation;
      document.getElementById('explain-result').style.display = 'block';
    } else {
      alert('Eroare: ' + (data.error || 'Ceva nu a funcționat'));
    }
  } catch (error) {
    alert('Eroare de conexiune: ' + error.message);
  } finally {
    setLoading(submitBtn, false);
  }
});

// Copy Button Functionality
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-target');
    const code = document.getElementById(targetId).textContent;
    
    navigator.clipboard.writeText(code).then(() => {
      const originalText = btn.textContent;
      btn.textContent = 'Copiat!';
      setTimeout(() => {
        btn.textContent = originalText;
      }, 2000);
    }).catch(err => {
      alert('Failed to copy: ' + err);
    });
  });
});

// Clear History
document.getElementById('clear-history')?.addEventListener('click', async () => {
  if (!confirm('Ești sigur că vrei să ștergi tot istoricul?')) return;
  
  try {
    const response = await fetch('/history', {
      method: 'DELETE'
    });
    
    if (response.ok) {
      location.reload();
    } else {
      alert('Eroare la ștergerea istoricului');
    }
  } catch (error) {
    alert('Eroare de conexiune: ' + error.message);
  }
});

// View History Item
async function viewHistory(id) {
  try {
    const response = await fetch(`/history/${id}`);
    const item = await response.json();
    
    if (response.ok) {
      const modal = document.getElementById('history-modal');
      const modalBody = document.getElementById('modal-body');
      const modalTitle = document.getElementById('modal-title');
      
      modalTitle.textContent = `Detalii #${item.id} - ${item.action_type}`;
      
      let content = `
        <p><strong>Data:</strong> ${new Date(item.created_at).toLocaleString('ro-RO')}</p>
        <p><strong>Limbaj:</strong> ${item.language}</p>
        <p><strong>Prompt:</strong> ${item.prompt}</p>
      `;
      
      if (item.input_code) {
        content += `<h4>Cod Input:</h4><pre>${escapeHtml(item.input_code)}</pre>`;
      }
      
      if (item.output_code && item.output_code !== 'Explanation provided') {
        content += `<h4>Cod Output:</h4><pre>${escapeHtml(item.output_code)}</pre>`;
      }
      
      if (item.explanation) {
        content += `<h4>Explicații/Note:</h4><div style="background: #d1ecf1; padding: 15px; border-radius: 5px; margin-top: 10px;">${escapeHtml(item.explanation)}</div>`;
      }
      
      modalBody.innerHTML = content;
      modal.style.display = 'block';
    } else {
      alert('Eroare la încărcarea detaliilor');
    }
  } catch (error) {
    alert('Eroare de conexiune: ' + error.message);
  }
}

// Delete History Item
async function deleteHistory(id) {
  if (!confirm('Ești sigur că vrei să ștergi acest element din istoric?')) return;
  
  try {
    const response = await fetch(`/history/${id}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      location.reload();
    } else {
      alert('Eroare la ștergerea elementului');
    }
  } catch (error) {
    alert('Eroare de conexiune: ' + error.message);
  }
}

// Close Modal
document.querySelector('.close-modal')?.addEventListener('click', () => {
  document.getElementById('history-modal').style.display = 'none';
});

window.addEventListener('click', (e) => {
  const modal = document.getElementById('history-modal');
  if (e.target === modal) {
    modal.style.display = 'none';
  }
});

// Helper Functions
function setLoading(button, isLoading) {
  const btnText = button.querySelector('.btn-text');
  const loading = button.querySelector('.loading');
  
  if (isLoading) {
    btnText.style.display = 'none';
    loading.style.display = 'inline-block';
    button.disabled = true;
  } else {
    btnText.style.display = 'inline-block';
    loading.style.display = 'none';
    button.disabled = false;
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
