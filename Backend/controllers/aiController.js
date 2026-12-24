import { aiProvider, getModel, ProviderError } from '../services/aiProvider.js';
import {
  chargeCredit,
  releaseCredit,
  releaseStaleCredits,
  reserveCredit,
} from '../services/credits.js';
import { summarizeText, validateText } from '../services/summarize.js';

const sendError = (req, res, { status, code, message }) => {
  res.locals.outcome = code;
  res.status(status).json({ code, message, requestId: req.id });
};

const sendUnexpected = (req, res, error, message) => {
  if (error instanceof ProviderError) {
    return sendError(req, res, error);
  }
  console.error(req.id, error);
  sendError(req, res, { status: 500, code: 'INTERNAL_ERROR', message });
};

export const summarize = async (req, res) => {
  const userId = req.user._id;
  let reservation = null;

  try {
    const invalid = validateText(req.body.text);
    if (invalid) {
      return sendError(req, res, { status: 400, ...invalid });
    }

    await releaseStaleCredits(userId);
    reservation = await reserveCredit(userId);
    if (!reservation) {
      return sendError(req, res, {
        status: 402,
        code: 'INSUFFICIENT_CREDITS',
        message: 'You have no credits left.',
      });
    }

    const summary = await summarizeText(req.body.text);
    await chargeCredit(userId, reservation.id);

    res.locals.outcome = 'OK';
    res.json({ summary, credits: reservation.credits, requestId: req.id });
  } catch (error) {
    if (reservation) {
      // If this fails too, releaseStaleCredits refunds the credit later
      await releaseCredit(userId, reservation.id).catch((releaseError) =>
        console.error(req.id, 'Credit release failed:', releaseError.message)
      );
    }
    sendUnexpected(req, res, error, 'Failed to summarize the text. Try again.');
  }
};

export const generateWritingAssistantResponse = async (req, res) => {
  try {
    const { prompt, tone = 'professional', length = 'medium' } = req.body;

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return sendError(req, res, {
        status: 400,
        code: 'PROMPT_REQUIRED',
        message: 'Prompt is required',
      });
    }

    const content = await aiProvider.complete({
      system:
        'You are Writify, a helpful writing assistant. Help users craft clear, high-quality writing and improve any text based on their prompt. Keep responses useful and concise.',
      user: `Write with a ${tone} tone and ${length} length. Prompt: ${prompt}`,
    });

    res.json({ content, model: getModel() });
  } catch (error) {
    sendUnexpected(req, res, error, 'Failed to generate AI response');
  }
};
