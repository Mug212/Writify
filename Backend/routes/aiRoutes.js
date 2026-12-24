import express from 'express';
import { generateWritingAssistantResponse } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/generate', protect, generateWritingAssistantResponse);

export default router;
