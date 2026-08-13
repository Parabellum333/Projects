import OpenAI from 'openai';

/**
 * Service pentru interacțiunea cu OpenAI API
 */
class OpenAIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    
    if (!this.apiKey) {
      console.warn('⚠️  OPENAI_API_KEY nu este setată. Funcționalitățile AI vor fi limitate.');
    }
    
    // Initialize client only if API key is present
    this.client = this.apiKey ? new OpenAI({
      apiKey: this.apiKey
    }) : null;
  }

  /**
   * Procesează conținutul folosind OpenAI Chat Completions
   * @param {Object} options - Opțiuni pentru procesare
   * @param {string} options.systemPrompt - Promptul de sistem
   * @param {string} options.userPrompt - Promptul utilizatorului
   * @param {string} options.model - Modelul de folosit
   * @param {number} options.maxTokens - Număr maxim de tokeni
   * @param {number} options.temperature - Temperatura (0-2)
   * @returns {Promise<Object>} Rezultatul procesării
   */
  async processContent({
    systemPrompt,
    userPrompt,
    model = 'gpt-4o-mini',
    maxTokens = 4000,
    temperature = 0.7
  }) {
    try {
      // Verifică dacă API key este configurat
      if (!this.apiKey) {
        throw new Error('OPENAI_API_KEY nu este configurată');
      }

      const completion = await this.client.chat.completions.create({
        model,
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: userPrompt
          }
        ],
        max_tokens: maxTokens,
        temperature,
        top_p: 1,
        frequency_penalty: 0,
        presence_penalty: 0
      });

      return {
        content: completion.choices[0].message.content,
        model: completion.model,
        usage: {
          promptTokens: completion.usage.prompt_tokens,
          completionTokens: completion.usage.completion_tokens,
          totalTokens: completion.usage.total_tokens
        },
        finishReason: completion.choices[0].finish_reason
      };
    } catch (error) {
      console.error('Eroare OpenAI:', error);
      
      // Handle specific OpenAI errors
      if (error.status === 401) {
        throw new Error('Cheie API OpenAI invalidă');
      } else if (error.status === 429) {
        throw new Error('Rate limit depășit. Încearcă din nou mai târziu.');
      } else if (error.status === 500) {
        throw new Error('Eroare server OpenAI. Încearcă din nou.');
      }
      
      throw error;
    }
  }

  /**
   * Listează modelele disponibile
   * @returns {Promise<Array>} Lista de modele
   */
  async listModels() {
    try {
      if (!this.apiKey) {
        // Returnează modele default dacă API key nu este setat
        return [
          { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Recomandat)' },
          { id: 'gpt-4o', name: 'GPT-4o' },
          { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
          { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }
        ];
      }

      const models = await this.client.models.list();
      
      // Filtrează doar modelele chat relevante
      const chatModels = models.data
        .filter(m => m.id.includes('gpt'))
        .map(m => ({
          id: m.id,
          name: this.formatModelName(m.id)
        }))
        .sort((a, b) => a.id.localeCompare(b.id));

      return chatModels;
    } catch (error) {
      console.error('Eroare la listarea modelelor:', error);
      
      // Returnează modele default în caz de eroare
      return [
        { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Recomandat)' },
        { id: 'gpt-4o', name: 'GPT-4o' },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }
      ];
    }
  }

  /**
   * Formatează numele modelului pentru afișare
   * @param {string} modelId - ID-ul modelului
   * @returns {string} Nume formatat
   */
  formatModelName(modelId) {
    const names = {
      'gpt-4o-mini': 'GPT-4o Mini (Recomandat)',
      'gpt-4o': 'GPT-4o',
      'gpt-4-turbo': 'GPT-4 Turbo',
      'gpt-4': 'GPT-4',
      'gpt-3.5-turbo': 'GPT-3.5 Turbo'
    };
    
    return names[modelId] || modelId.toUpperCase();
  }

  /**
   * Verifică dacă serviciul este disponibil
   * @returns {boolean} true dacă API key este configurat
   */
  isAvailable() {
    return !!this.apiKey;
  }
}

export default OpenAIService;
