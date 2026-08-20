/**
 * Transcrie audio folosind OpenAI Whisper API
 */
export async function transcribeAudio(audioArrayBuffer) {
  const apiKey = await getOpenAIKey();
  
  if (!apiKey) {
    throw new Error('Cheia API OpenAI nu este configurată');
  }

  // Convertește ArrayBuffer în Blob
  const blob = new Blob([audioArrayBuffer], { type: 'audio/webm' });

  // Creează FormData pentru upload
  const formData = new FormData();
  formData.append('file', blob, 'recording.webm');
  formData.append('model', 'whisper-1');
  formData.append('language', 'ro'); // Limba română

  try {
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: formData
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Eroare la transcriere');
    }

    const data = await response.json();
    return data.text;
  } catch (error) {
    console.error('Eroare la transcrierea audio:', error);
    throw error;
  }
}

/**
 * Generează rezumat folosind OpenAI GPT API
 */
export async function generateSummary(transcription) {
  const apiKey = await getOpenAIKey();
  
  if (!apiKey) {
    throw new Error('Cheia API OpenAI nu este configurată');
  }

  const prompt = `
Te rog să generezi un rezumat detaliat al următoarei transcrieri de meeting.
Include:
1. Subiectul principal al discuției
2. Punctele cheie discutate
3. Deciziile luate
4. Acțiuni și task-uri asignate (dacă există)
5. Următorii pași

Transcrierea:
${transcription}

Răspunde în limba română, structurat și concis.
`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Ești un asistent profesionist care specializează în crearea de rezumate pentru întâlniri de afaceri.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Eroare la generarea rezumatului');
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Eroare la generarea rezumatului:', error);
    throw error;
  }
}

/**
 * Obține cheia API OpenAI din storage
 */
async function getOpenAIKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['openAIKey'], (result) => {
      resolve(result.openAIKey || null);
    });
  });
}
