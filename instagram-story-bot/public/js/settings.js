// Settings JavaScript

document.addEventListener('DOMContentLoaded', function() {
  const saveBtn = document.getElementById('saveSettingsBtn');
  const saveStatus = document.getElementById('saveStatus');

  if (saveBtn) {
    saveBtn.addEventListener('click', async function() {
      try {
        const autoResponseEnabled = document.getElementById('auto_response_enabled').value;
        const responseMessage = document.getElementById('response_message').value;

        // Save auto_response_enabled setting
        await fetch('/api/settings/auto_response_enabled', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: autoResponseEnabled })
        });

        // Save response_message setting
        await fetch('/api/settings/response_message', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: responseMessage })
        });

        saveStatus.textContent = 'Settings saved successfully!';
        saveStatus.className = 'status-message success';

        setTimeout(() => {
          saveStatus.textContent = '';
          saveStatus.className = 'status-message';
        }, 3000);
      } catch (error) {
        saveStatus.textContent = 'Error saving settings: ' + error.message;
        saveStatus.className = 'status-message error';
      }
    });
  }
});
