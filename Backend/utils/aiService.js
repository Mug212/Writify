const normalizePrompt = (prompt = '') => prompt.trim();

export const buildAiRequest = (prompt, options = {}) => {
  return {
    prompt: normalizePrompt(prompt),
    tone: options.tone || 'professional',
    length: options.length || 'medium',
  };
};

export default {
  buildAiRequest,
};
