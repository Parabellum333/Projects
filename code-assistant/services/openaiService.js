require('dotenv').config();
const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const SUPPORTED_LANGUAGES = ['JavaScript', 'Python', 'Java', 'C++'];

async function completeCode(prompt, language, existingCode = '') {
  const systemPrompt = `You are an expert code assistant. Complete the following ${language} code based on the user's prompt. 
  Return ONLY the completed code without any explanations or markdown formatting.`;

  const userMessage = existingCode 
    ? `Prompt: ${prompt}\n\nExisting code to complete:\n${existingCode}`
    : `Prompt: ${prompt}\n\nWrite complete ${language} code.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage }
    ],
    temperature: 0.7,
    max_tokens: 2000
  });

  return response.choices[0].message.content.trim();
}

async function debugCode(code, language) {
  const systemPrompt = `You are an expert code debugger. Analyze the following ${language} code, identify errors, and provide corrected code.
  Return your response in this exact format:
  
  ERRORS_FOUND:
  [List of errors]
  
  CORRECTED_CODE:
  [The corrected code only, no markdown]`;

  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Debug this ${language} code:\n\n${code}` }
    ],
    temperature: 0.5,
    max_tokens: 2000
  });

  const content = response.choices[0].message.content.trim();
  
  // Parse the response
  const errorsMatch = content.match(/ERRORS_FOUND:([\s\S]*?)CORRECTED_CODE:/i);
  const codeMatch = content.match(/CORRECTED_CODE:([\s\S]*)/i);
  
  return {
    errors: errorsMatch ? errorsMatch[1].trim() : 'No specific errors listed',
    correctedCode: codeMatch ? codeMatch[1].trim() : content
  };
}

async function explainCode(code, language) {
  const systemPrompt = `You are a coding instructor. Explain the following ${language} code in simple, easy-to-understand language.
  Avoid technical jargon when possible. Use analogies if helpful.
  Return ONLY the explanation without any markdown formatting.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Explain this ${language} code in simple terms:\n\n${code}` }
    ],
    temperature: 0.7,
    max_tokens: 1500
  });

  return response.choices[0].message.content.trim();
}

module.exports = {
  completeCode,
  debugCode,
  explainCode,
  SUPPORTED_LANGUAGES
};
