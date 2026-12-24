import OpenAI from 'openai';

const PLACEHOLDER_KEY = 'your-openai-api-key';
const DEFAULT_TIMEOUT_MS = 30_000;

export const getModel = () => process.env.OPENAI_MODEL || 'gpt-4o-mini';

/** An AI failure with a status, code and message that are safe to show the user. */
export class ProviderError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.code = code;
  }
}

let client;

// Created on first use so the server can still run without an OpenAI key
const getClient = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === PLACEHOLDER_KEY) {
    throw new ProviderError(
      503,
      'AI_NOT_CONFIGURED',
      'AI is not configured. Set OPENAI_API_KEY in Backend/.env'
    );
  }
  client ??= new OpenAI({ apiKey, maxRetries: 0 });
  return client;
};

// An object rather than a bare function so tests can replace `complete`
export const aiProvider = {
  async complete({ system, user, temperature = 0.7 }) {
    const openai = getClient();
    let completion;
    try {
      completion = await openai.chat.completions.create(
        {
          model: getModel(),
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature,
        },
        { timeout: Number(process.env.OPENAI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS }
      );
    } catch (error) {
      if (error instanceof OpenAI.APIConnectionTimeoutError) {
        throw new ProviderError(504, 'AI_TIMEOUT', 'The request timed out. Try again.');
      }
      console.error('AI provider error:', error.status ?? '', error.code ?? error.name);
      throw new ProviderError(
        502,
        'AI_UNAVAILABLE',
        'The AI service is unavailable right now. Try again shortly.'
      );
    }

    const content = completion.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new ProviderError(502, 'AI_EMPTY_RESPONSE', 'The AI returned an empty response. Try again.');
    }
    return content;
  },
};
