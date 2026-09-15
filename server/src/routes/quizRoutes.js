import { Router } from 'express';
import {
  getPublicTopics,
  getQuizByTopic,
  submitAttempt,
} from '../controllers/contentController.js';

const router = Router();

router.get('/topics', getPublicTopics);
router.get('/quiz/:topic', getQuizByTopic);
router.post('/submit', submitAttempt);

export default router;
