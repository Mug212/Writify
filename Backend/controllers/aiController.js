import OpenAI from 'openai';

const PLACEHOLDER_KEY = 'your-openai-api-key';

let openai;

// Created on first use so the server can still run without an OpenAI key
const getClient = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === PLACEHOLDER_KEY) {
    return null;
  }
  openai ??= new OpenAI({ apiKey });
  return openai;
};

export const generateWritingAssistantResponse = async (req, res) => {
  try {
    const { prompt, tone = 'professional', length = 'medium' } = req.body;

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ message: 'Prompt is required' });
    }

    const client = getClient();
    if (!client) {
      return res.status(503).json({
        message: 'AI is not configured. Set OPENAI_API_KEY in Backend/.env',
      });
    }

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are Writify, a helpful writing assistant. Help users craft clear, high-quality writing and improve any text based on their prompt. Keep responses useful and concise.',
        },
        {
          role: 'user',
          content: `Write with a ${tone} tone and ${length} length. Prompt: ${prompt}`,
        },
      ],
      temperature: 0.7,
    });

    const content = completion.choices?.[0]?.message?.content || 'No response generated.';

    res.json({
      content,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to generate AI response',
      error: error.message,
    });
  }
};
