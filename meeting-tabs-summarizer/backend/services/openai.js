const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    
    if (!this.apiKey) {
      console.warn('⚠️  OPENAI_API_KEY not set. OpenAI features will not work.');
    }

    this.client = this.apiKey ? new OpenAI({ apiKey: this.apiKey }) : null;
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    this.maxTokens = parseInt(process.env.OPENAI_MAX_TOKENS) || 2000;
    this.temperature = parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7;
  }

  /**
   * Generează un rezumat pentru conținutul unei întâlniri
   * @param {Object} content - Conținutul extras din tab-uri
   * @returns {Promise<Object>} - Rezumatul generat
   */
  async generateMeetingSummary(content) {
    if (!this.client) {
      throw new Error('OpenAI API key not configured');
    }

    const prompt = this.buildSummaryPrompt(content);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `Ești un asistent specializat în generarea de rezumate pentru întâlniri. 
Analizează conținutul furnizat și extrage informațiile cheie într-un format structurat.
Răspunde DOAR în limba română.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        response_format: { type: 'json_object' }
      });

      const result = JSON.parse(response.choices[0].message.content);
      
      return {
        overview: result.overview || '',
        keyPoints: result.keyPoints || [],
        decisions: result.decisions || [],
        actionItems: this.parseActionItems(result.actionItems || []),
        participants: result.participants || [],
        meetingType: this.detectMeetingType(content),
        confidence: result.confidence || 0.9
      };
    } catch (error) {
      console.error('Error generating summary with OpenAI:', error.message);
      
      // Fallback la un rezumat basic dacă OpenAI eșuează
      return this.generateBasicSummary(content);
    }
  }

  /**
   * Extrage sarcinile de acțiune din text
   * @param {string} text - Textul din care să extragă sarcinile
   * @returns {Promise<Array>} - Lista de sarcini de acțiune
   */
  async extractActionItems(text) {
    if (!this.client) {
      return this.extractBasicActionItems(text);
    }

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `Ești un asistent care extrage sarcini de acțiune din texte.
Identifică toate acțiunile care trebuie întreprinse, cine este responsabil și când ar trebui finalizate.
Răspunde DOAR în limba română.`
          },
          {
            role: 'user',
            content: `Extrage toate sarcinile de acțiune din următorul text:\n\n${text}`
          }
        ],
        temperature: 0.5,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      });

      const result = JSON.parse(response.choices[0].message.content);
      return this.parseActionItems(result.tasks || result.actionItems || []);
    } catch (error) {
      console.error('Error extracting action items:', error.message);
      return this.extractBasicActionItems(text);
    }
  }

  /**
   * Rezumat basic fără OpenAI (fallback)
   */
  generateBasicSummary(content) {
    const allText = this.extractAllText(content);
    const sentences = allText.split(/[.!?]+/).filter(s => s.trim().length > 20);
    
    // Primele 5 propoziții ca overview
    const overview = sentences.slice(0, 5).join('. ') + '.';
    
    // Extrage titluri și heading-uri ca puncte cheie
    const keyPoints = [];
    if (content.meetingTabs) {
      content.meetingTabs.forEach(tab => {
        if (tab.metadata?.h1) {
          keyPoints.push(...tab.metadata.h1.slice(0, 3));
        }
        if (tab.metadata?.h2) {
          keyPoints.push(...tab.metadata.h2.slice(0, 3));
        }
      });
    }

    return {
      overview: overview || 'Nu s-a putut genera un rezumat automat.',
      keyPoints: keyPoints.slice(0, 10),
      decisions: [],
      actionItems: this.extractBasicActionItems(allText),
      participants: [],
      meetingType: this.detectMeetingType(content),
      confidence: 0.5
    };
  }

  /**
   * Extrage sarcinile de acțiune basic (fără AI)
   */
  extractBasicActionItems(text) {
    const actionPatterns = [
      /trebuie să\s+(.+?)(?:\.|$)/gi,
      /va\s+(.+?)(?:\.|$)/gi,
      /o să\s+(.+?)(?:\.|$)/gi,
      /acțiune[:\s]+(.+?)(?:\.|$)/gi,
      /task[:\s]+(.+?)(?:\.|$)/gi,
      /de făcut[:\s]+(.+?)(?:\.|$)/gi
    ];

    const tasks = [];
    
    for (const pattern of actionPatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        if (match[1] && match[1].trim().length > 5) {
          tasks.push({
            title: match[1].trim().substring(0, 100),
            description: '',
            priority: 'medium',
            completed: false
          });
        }
      }
    }

    // Elimină duplicatele
    const uniqueTasks = [];
    const seen = new Set();
    for (const task of tasks) {
      const key = task.title.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueTasks.push(task);
      }
    }

    return uniqueTasks.slice(0, 20);
  }

  /**
   * Parsează sarcinile de acțiune din răspunsul AI
   */
  parseActionItems(items) {
    if (!Array.isArray(items)) {
      return [];
    }

    return items.map(item => ({
      title: item.title || item.task || item.description || '',
      description: item.description || item.details || '',
      assignee: item.assignee || item.responsible || item.person || '',
      priority: item.priority || 'medium',
      dueDate: item.dueDate || item.due_date || item.deadline || null,
      completed: item.completed || false
    })).filter(item => item.title && item.title.length > 0);
  }

  /**
   * Construiește prompt-ul pentru generarea rezumatului
   */
  buildSummaryPrompt(content) {
    let prompt = 'Analizează următoarele informații din tab-urile unei întâlniri și generează un rezumat structurat.\n\n';

    if (content.meetingTabs && Array.isArray(content.meetingTabs)) {
      prompt += 'TAB-URI ANALIZATE:\n';
      prompt += '==================\n\n';

      content.meetingTabs.forEach((tab, index) => {
        prompt += `Tab ${index + 1}: ${tab.title || 'Fără titlu'}\n`;
        prompt += `URL: ${tab.url || 'N/A'}\n`;
        prompt += `Tip: ${tab.type || 'unknown'}\n`;
        
        if (tab.bodyText || tab.fullText) {
          const text = tab.bodyText || tab.fullText;
          // Trunchiază textul dacă e prea lung (max 2000 caractere per tab)
          const truncatedText = text.length > 2000 
            ? text.substring(0, 2000) + '...' 
            : text;
          prompt += `Conținut: ${truncatedText}\n`;
        }

        if (tab.chatMessages && tab.chatMessages.length > 0) {
          prompt += 'Mesaje chat:\n';
          tab.chatMessages.slice(0, 20).forEach(msg => {
            prompt += `  - ${msg.author || 'Unknown'}: ${msg.text?.substring(0, 100) || ''}\n`;
          });
        }

        prompt += '\n---\n\n';
      });
    }

    prompt += '\nGenerează un răspuns JSON cu următoarea structură:\n';
    prompt += `{
  "overview": "Prezentare generală a întâlnirii (2-3 propoziții)",
  "keyPoints": ["punctul cheie 1", "punctul cheie 2", ...],
  "decisions": ["decizia 1", "decizia 2", ...],
  "actionItems": [
    {"title": "titlu sarcină", "assignee": "persoana responsabilă", "priority": "high|medium|low"}
  ],
  "participants": ["nume participant 1", ...],
  "confidence": 0.9
}`;

    return prompt;
  }

  /**
   * Detectează tipul de întâlnire din conținut
   */
  detectMeetingType(content) {
    if (!content.meetingTabs || !Array.isArray(content.meetingTabs)) {
      return 'unknown';
    }

    const urls = content.meetingTabs.map(tab => tab.url || '').join(' ');
    
    if (urls.includes('meet.google.com')) return 'google_meet';
    if (urls.includes('zoom.us')) return 'zoom';
    if (urls.includes('docs.google.com')) return 'google_docs';
    if (urls.includes('chat.google.com')) return 'google_chat';
    if (urls.includes('teams.microsoft.com')) return 'teams';
    if (urls.includes('slack.com')) return 'slack';
    
    return 'other';
  }

  /**
   * Extrage tot textul din conținut
   */
  extractAllText(content) {
    let allText = '';

    if (content.meetingTabs && Array.isArray(content.meetingTabs)) {
      content.meetingTabs.forEach(tab => {
        if (tab.title) allText += tab.title + '. ';
        if (tab.bodyText) allText += tab.bodyText + ' ';
        if (tab.fullText) allText += tab.fullText + ' ';
        if (tab.chatMessages) {
          tab.chatMessages.forEach(msg => {
            if (msg.text) allText += msg.text + ' ';
          });
        }
      });
    }

    return allText;
  }
}

module.exports = OpenAIService;
