import express from 'express';
import { generateWritingAssistantResponse, summarize } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import { requestLog } from '../middleware/requestLog.js';

const router = express.Router();

router.use(requestLog);
router.post('/generate', protect, generateWritingAssistantResponse);
router.post('/summarize', protect, summarize);

export default router;
