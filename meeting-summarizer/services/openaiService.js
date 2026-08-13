const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Transcribe audio/video file using Whisper API
   * @param {string} filePath - Path to the audio/video file
   * @returns {Promise<string>} - Transcription text
   */
  async transcribeAudio(filePath) {
    try {
      const fileExtension = path.extname(filePath).toLowerCase();
      
      // Whisper supported formats: mp3, mp4, mpeg, mpga, m4a, wav, webm
      const transcription = await this.openai.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: 'whisper-1',
        language: 'ro', // Romanian language
        response_format: 'text'
      });

      return transcription;
    } catch (error) {
      console.error('Error transcribing audio:', error);
      throw new Error(`Transcription failed: ${error.message}`);
    }
  }

  /**
   * Generate meeting summary from transcription
   * @param {string} transcription - Meeting transcription text
   * @returns {Promise<object>} - Summary with 5 points and action items
   */
  async generateSummary(transcription) {
    try {
      const prompt = `
Te rog să analizezi următoarea transcriere a unei întâlniri și să generezi:

1. Un rezumat în EXACT 5 puncte principale care surprind esența discuțiilor
2. O listă cu sarcinile de acțiune identificate (action items)

Formatul răspunsului trebuie să fie JSON:
{
  "summary": ["punctul 1", "punctul 2", "punctul 3", "punctul 4", "punctul 5"],
  "actionItems": ["sarcina 1", "sarcina 2", ...]
}

Transcrierea întâlnirii:
${transcription.substring(0, 15000)}
`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'Ești un asistent specializat în sumarizarea întâlnirilor. Răspunzi ÎNTOTDEAUNA în limba română.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1500
      });

      const responseContent = completion.choices[0].message.content;
      
      // Parse JSON response
      try {
        // Try to extract JSON from the response
        const jsonMatch = responseContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const result = JSON.parse(jsonMatch[0]);
          return result;
        }
        
        // Fallback: parse the entire response
        return JSON.parse(responseContent);
      } catch (parseError) {
        console.error('Error parsing AI response:', parseError);
        // Return a structured fallback
        return {
          summary: ['Rezumat indisponibil - eroare la procesare'],
          actionItems: []
        };
      }
    } catch (error) {
      console.error('Error generating summary:', error);
      throw new Error(`Summary generation failed: ${error.message}`);
    }
  }

  /**
   * Export summary to Notion
   * @param {object} meetingData - Meeting data including summary and action items
   * @returns {Promise<object>} - Notion page creation response
   */
  async exportToNotion(meetingData) {
    try {
      const notionApiKey = process.env.NOTION_API_KEY;
      const databaseId = process.env.NOTION_DATABASE_ID;

      if (!notionApiKey || !databaseId) {
        throw new Error('Notion API credentials not configured');
      }

      const response = await fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${notionApiKey}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          parent: { database_id: databaseId },
          properties: {
            Title: {
              title: [
                {
                  text: {
                    content: meetingData.title || 'Meeting Summary'
                  }
                }
              ]
            }
          },
          children: [
            {
              object: 'block',
              heading_2: {
                rich_text: [{ text: { content: '📋 Rezumat' } }]
              }
            },
            ...meetingData.summary.map(point => ({
              object: 'block',
              bulleted_list_item: {
                rich_text: [{ text: { content: point } }]
              }
            })),
            {
              object: 'block',
              heading_2: {
                rich_text: [{ text: { content: '✅ Sarcini de Acțiune' } }]
              }
            },
            ...meetingData.actionItems.map(item => ({
              object: 'block',
              to_do: {
                rich_text: [{ text: { content: item } }],
                checked: false
              }
            }))
          ]
        })
      });

      return await response.json();
    } catch (error) {
      console.error('Error exporting to Notion:', error);
      throw new Error(`Notion export failed: ${error.message}`);
    }
  }
}

module.exports = new OpenAIService();
