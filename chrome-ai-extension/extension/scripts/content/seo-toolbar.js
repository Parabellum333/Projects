// SEO Toolbar

(function() {
  if (window.seoToolbarLoaded) return;
  window.seoToolbarLoaded = true;

  function createToolbar() {
    const toolbar = document.createElement('div');
    toolbar.id = 'seo-toolbar';
    toolbar.innerHTML = `
      <div class="seo-toggle">SEO</div>
      <div class="seo-panel hidden">
        <h4>SEO Analysis</h4>
        <div class="seo-metrics">
          <div class="seo-metric">
            <span class="label">Title:</span>
            <span id="seo-title-status">Checking...</span>
          </div>
          <div class="seo-metric">
            <span class="label">Meta Description:</span>
            <span id="seo-meta-status">Checking...</span>
          </div>
          <div class="seo-metric">
            <span class="label">H1 Tags:</span>
            <span id="seo-h1-status">Checking...</span>
          </div>
          <div class="seo-metric">
            <span class="label">Images:</span>
            <span id="seo-images-status">Checking...</span>
          </div>
          <div class="seo-metric">
            <span class="label">Word Count:</span>
            <span id="seo-words-status">Checking...</span>
          </div>
        </div>
        <button id="seo-analyze-btn">Full Analysis</button>
        <div id="seo-full-report"></div>
      </div>
    `;

    toolbar.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      z-index: 999997;
      font-family: system-ui, sans-serif;
    `;

    document.body.appendChild(toolbar);
    setupToolbarEvents();
    analyzePage();
  }

  function setupToolbarEvents() {
    const toggle = document.querySelector('#seo-toolbar .seo-toggle');
    const panel = document.querySelector('#seo-toolbar .seo-panel');
    
    toggle.addEventListener('click', () => {
      panel.classList.toggle('hidden');
    });

    document.querySelector('#seo-analyze-btn').addEventListener('click', runFullAnalysis);
  }

  function analyzePage() {
    const title = document.title;
    const metaDesc = document.querySelector('meta[name="description"]')?.content;
    const h1Tags = document.querySelectorAll('h1');
    const images = document.querySelectorAll('img');
    const words = document.body.innerText.split(/\s+/).length;

    // Update status
    document.getElementById('seo-title-status').textContent = 
      title && title.length <= 60 ? '✓ Good' : '⚠ Check length';
    document.getElementById('seo-meta-status').textContent = 
      metaDesc ? '✓ Present' : '✗ Missing';
    document.getElementById('seo-h1-status').textContent = 
      h1Tags.length === 1 ? '✓ Good' : `⚠ ${h1Tags.length} found`;
    document.getElementById('seo-images-status').textContent = 
      `${images.length} total`;
    document.getElementById('seo-words-status').textContent = words;
  }

  async function runFullAnalysis() {
    const reportDiv = document.getElementById('seo-full-report');
    reportDiv.textContent = 'Analyzing...';

    const html = document.documentElement.outerHTML;
    
    try {
      const settings = await chrome.storage.local.get('apiBaseUrl');
      const response = await fetch(`${settings.apiBaseUrl}/api/seo/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, url: window.location.href })
      });

      const data = await response.json();
      
      if (data.analysis) {
        reportDiv.innerHTML = `
          <h5>Issues Found: ${data.analysis.issues.length}</h5>
          <ul>${data.analysis.issues.map(i => `<li>${i}</li>`).join('')}</ul>
        `;
      }
    } catch (error) {
      reportDiv.textContent = 'Error running analysis';
    }
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createToolbar);
  } else {
    createToolbar();
  }
})();
