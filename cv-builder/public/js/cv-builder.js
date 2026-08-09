// JavaScript specific pentru CV Builder
document.addEventListener('DOMContentLoaded', function() {
  let currentCvId = null;
  let currentKeywords = '';
  let coverLetterId = null;

  // Tab switching
  const tabBtns = document.querySelectorAll('.tab-btn');
  const cvTab = document.getElementById('cvTab');
  const coverLetterTab = document.getElementById('coverLetterTab');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', function() {
      tabBtns.forEach(b => b.classList.remove('active'));
      this.classList.add('active');

      if (this.dataset.tab === 'cv') {
        cvTab.classList.remove('hidden');
        coverLetterTab.classList.add('hidden');
      } else {
        cvTab.classList.add('hidden');
        coverLetterTab.classList.remove('hidden');
      }
    });
  });

  // Step 1: Upload/Introducere CV
  const cvUploadForm = document.getElementById('cvUploadForm');
  if (cvUploadForm) {
    cvUploadForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      const processBtn = document.getElementById('processCvBtn');
      setLoading(processBtn, true);

      const formData = new FormData(this);
      const fileInput = document.getElementById('cvFile');
      const textInput = document.getElementById('cvText');

      // Verifică dacă există fișier sau text
      if (!fileInput.files[0] && !textInput.value.trim()) {
        showNotification('Te rugăm să încarci un fișier sau să introduci textul CV-ului', 'error');
        setLoading(processBtn, false);
        return;
      }

      try {
        const response = await fetch('/cv/process-cv', {
          method: 'POST',
          body: formData
        });

        const result = await response.json();

        if (response.ok && result.success) {
          currentCvId = result.cvId;
          document.getElementById('cvId').value = currentCvId;
          
          // Show step 2
          document.getElementById('step2').classList.remove('hidden');
          document.getElementById('step2').scrollIntoView({ behavior: 'smooth' });
          
          showNotification('CV procesat cu succes!');
        } else {
          throw new Error(result.error || 'Eroare la procesarea CV-ului');
        }
      } catch (error) {
        showNotification(error.message, 'error');
      } finally {
        setLoading(processBtn, false);
      }
    });
  }

  // Extract keywords
  const extractKeywordsBtn = document.getElementById('extractKeywordsBtn');
  if (extractKeywordsBtn) {
    extractKeywordsBtn.addEventListener('click', async function() {
      const jobDescription = document.getElementById('jobDescription').value;
      
      if (!jobDescription.trim()) {
        showNotification('Te rugăm să introduci descrierea jobului', 'error');
        return;
      }

      setLoading(this, true);

      try {
        const result = await apiCall('/cv/extract-keywords', 'POST', { jobDescription });
        
        currentKeywords = result.keywords;
        
        // Display keywords
        const keywordsResult = document.getElementById('keywordsResult');
        const keywordsList = document.getElementById('keywordsList');
        
        keywordsList.innerHTML = '';
        const keywordsArray = currentKeywords.split(',').map(k => k.trim());
        keywordsArray.forEach(kw => {
          if (kw) {
            const tag = document.createElement('span');
            tag.className = 'keyword-tag';
            tag.textContent = kw;
            keywordsList.appendChild(tag);
          }
        });
        
        keywordsResult.classList.remove('hidden');
        showNotification('Keyword-uri extrase cu succes!');
      } catch (error) {
        showNotification(error.message, 'error');
      } finally {
        setLoading(extractKeywordsBtn, false, 'Extrage Keyword-uri');
      }
    });
  }

  // Optimize CV
  const jobDescriptionForm = document.getElementById('jobDescriptionForm');
  if (jobDescriptionForm) {
    jobDescriptionForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      const submitBtn = this.querySelector('button[type="submit"]');
      setLoading(submitBtn, true);

      const jobDescription = document.getElementById('jobDescription').value;
      
      if (!jobDescription.trim()) {
        showNotification('Te rugăm să introduci descrierea jobului', 'error');
        setLoading(submitBtn, false);
        return;
      }

      try {
        const result = await apiCall('/cv/optimize-cv', 'POST', {
          cvId: currentCvId,
          jobDescription,
          keywords: currentKeywords
        });

        // Display optimized CV
        document.getElementById('optimizedCvContent').textContent = result.optimizedContent;
        
        // Update export links
        document.getElementById('exportCvPdf').href = `/cv/export-pdf/cv/${result.cvId}`;
        document.getElementById('exportCvDocx').href = `/cv/export-docx/cv/${result.cvId}`;
        
        // Show step 3
        document.getElementById('step3').classList.remove('hidden');
        document.getElementById('step3').scrollIntoView({ behavior: 'smooth' });
        
        showNotification('CV optimizat cu succes!');
      } catch (error) {
        showNotification(error.message, 'error');
      } finally {
        setLoading(submitBtn, false, 'Optimizează CV-ul');
      }
    });
  }

  // Generate Cover Letter
  const generateCoverLetterBtn = document.getElementById('generateCoverLetterBtn');
  if (generateCoverLetterBtn) {
    generateCoverLetterBtn.addEventListener('click', async function() {
      const companyName = document.getElementById('clCompanyName').value;
      const position = document.getElementById('clPosition').value;
      const jobDescription = document.getElementById('jobDescription').value;

      if (!jobDescription.trim()) {
        showNotification('Descrierea jobului este necesară', 'error');
        return;
      }

      setLoading(this, true);

      try {
        const result = await apiCall('/cv/generate-cover-letter', 'POST', {
          cvId: currentCvId,
          jobDescription,
          companyName,
          position
        });

        coverLetterId = result.coverLetterId;
        
        // Display cover letter
        document.getElementById('coverLetterContent').textContent = result.content;
        
        // Update export links
        document.getElementById('exportClPdf').href = `/cv/export-pdf/cover-letter/${coverLetterId}`;
        document.getElementById('exportClDocx').href = `/cv/export-docx/cover-letter/${coverLetterId}`;
        
        // Show result
        document.getElementById('coverLetterResult').classList.remove('hidden');
        
        showNotification('Scrisoare de intenție generată cu succes!');
      } catch (error) {
        showNotification(error.message, 'error');
      } finally {
        setLoading(generateCoverLetterBtn, false, 'Generează Scrisoare');
      }
    });
  }

  // Pre-fill cover letter form from step 2
  const companyNameInput = document.getElementById('companyName');
  const positionInput = document.getElementById('position');
  const clCompanyNameInput = document.getElementById('clCompanyName');
  const clPositionInput = document.getElementById('clPosition');

  if (companyNameInput && clCompanyNameInput) {
    companyNameInput.addEventListener('input', function() {
      clCompanyNameInput.value = this.value;
    });
  }

  if (positionInput && clPositionInput) {
    positionInput.addEventListener('input', function() {
      clPositionInput.value = this.value;
    });
  }
});
