require('dotenv').config();
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function generateXThread(text) {
  const completion = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: "You are an expert at creating engaging X (Twitter) threads. Generate exactly 10 tweets that break down the content into a compelling thread. Each tweet should be under 280 characters and numbered (1/10, 2/10, etc.)."
      },
      {
        role: "user",
        content: `Transform this content into a 10-tweet X thread:\n\n${text}`
      }
    ],
    temperature: 0.7,
    max_tokens: 1500
  });

  return completion.choices[0].message.content;
}

async function generateYouTubeScript(text) {
  const completion = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: "You are a professional YouTube scriptwriter. Create a 3-5 minute video script (approximately 450-750 words) with an engaging hook, clear structure, and call-to-action. Include timestamps and visual cues."
      },
      {
        role: "user",
        content: `Create a YouTube script from this content:\n\n${text}`
      }
    ],
    temperature: 0.7,
    max_tokens: 1000
  });

  return completion.choices[0].message.content;
}

async function generateLinkedInPost(text) {
  const completion = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: "You are a LinkedIn content expert. Create a professional yet engaging LinkedIn post that summarizes the key insights. Use appropriate formatting, hashtags (3-5), and keep it under 1300 characters."
      },
      {
        role: "user",
        content: `Create a LinkedIn post from this content:\n\n${text}`
      }
    ],
    temperature: 0.7,
    max_tokens: 500
  });

  return completion.choices[0].message.content;
}

async function generateInstagramReel(text) {
  const completion = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: "You are an Instagram Reels expert. Create a creative reel idea with: hook (first 3 seconds), scene-by-scene breakdown, on-screen text suggestions, trending audio recommendation, and caption with hashtags."
      },
      {
        role: "user",
        content: `Create an Instagram Reel idea from this content:\n\n${text}`
      }
    ],
    temperature: 0.7,
    max_tokens: 600
  });

  return completion.choices[0].message.content;
}

async function transformContent(text) {
  try {
    const [xThread, youtubeScript, linkedinPost, instagramReel] = await Promise.all([
      generateXThread(text),
      generateYouTubeScript(text),
      generateLinkedInPost(text),
      generateInstagramReel(text)
    ]);

    return {
      xThread,
      youtubeScript,
      linkedinPost,
      instagramReel
    };
  } catch (error) {
    console.error('Error transforming content:', error);
    throw error;
  }
}

module.exports = {
  transformContent,
  generateXThread,
  generateYouTubeScript,
  generateLinkedInPost,
  generateInstagramReel
};
