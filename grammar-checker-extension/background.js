// Background service worker pentru Grammar Checker Extension

// Ascultă mesajele de la content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'checkGrammar') {
    checkGrammarWithLanguageTool(request.text, request.language || 'ro')
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep channel open for async response
  }
  
  if (request.action === 'checkGrammarOpenAI') {
    checkGrammarWithOpenAI(request.text, request.language || 'ro')
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ error: error.message }));
    return true;
  }
  
  if (request.action === 'getSettings') {
    chrome.storage.sync.get(['apiKey', 'apiProvider', 'language'], (result) => {
      sendResponse({
        apiKey: result.apiKey || '',
        apiProvider: result.apiProvider || 'languagetool',
        language: result.language || 'ro'
      });
    });
    return true;
  }
  
  if (request.action === 'saveSettings') {
    chrome.storage.sync.set({
      apiKey: request.apiKey,
      apiProvider: request.apiProvider,
      language: request.language
    }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Funcție pentru verificarea gramaticii cu LanguageTool API
async function checkGrammarWithLanguageTool(text, language = 'ro') {
  try {
    const url = 'https://api.languagetool.org/v2/check';
    const params = new URLSearchParams({
      text: text,
      language: language,
      enabledOnly: 'false'
    });
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: params
    });
    
    if (!response.ok) {
      throw new Error(`LanguageTool API error: ${response.status}`);
    }
    
    const data = await response.json();
    return {
      matches: data.matches || [],
      provider: 'languagetool'
    };
  } catch (error) {
    console.error('LanguageTool error:', error);
    throw error;
  }
}

// Funcție pentru verificarea gramaticii cu OpenAI API
async function checkGrammarWithOpenAI(text, language = 'ro') {
  try {
    // Obține API key din storage
    const result = await chrome.storage.sync.get(['apiKey']);
    const apiKey = result.apiKey;
    
    if (!apiKey) {
      throw new Error('OpenAI API key nu este configurat');
    }
    
    const languageName = language === 'ro' ? 'Romanian' : language === 'en' ? 'English' : language;
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are a grammar checker assistant. Analyze the following ${languageName} text for grammar, spelling, and punctuation errors. Return a JSON array of errors with: offset (position), length, message, replacements (array of suggestions), and rule (error type). Only return the JSON array, nothing else.`
          },
          {
            role: 'user',
            content: text
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`OpenAI API error: ${errorData.error?.message || response.status}`);
    }
    
    const data = await response.json();
    const content = data.choices[0]?.message?.content || '[]';
    
    // Parsează răspunsul JSON
    let errors;
    try {
      // Încearcă să extragă JSON-ul din răspuns
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        errors = JSON.parse(jsonMatch[0]);
      } else {
        errors = JSON.parse(content);
      }
    } catch (parseError) {
      console.error('Parse error:', parseError);
      errors = [];
    }
    
    // Converteste formatul OpenAI în format compatibil
    const matches = errors.map(err => ({
      message: err.message || 'Error detected',
      shortMessage: err.rule || 'Grammar',
      replacements: err.replacements || [],
      offset: err.offset || 0,
      length: err.length || 0,
      rule: {
        id: err.rule || 'grammar',
        description: err.message || 'Grammar issue'
      },
      sentence: text.substring(Math.max(0, err.offset - 20), Math.min(text.length, err.offset + err.length + 20))
    }));
    
    return {
      matches: matches,
      provider: 'openai'
    };
  } catch (error) {
    console.error('OpenAI error:', error);
    throw error;
  }
}
