import { Router } from 'express';
import {
  getDashboardStats,
  getAttempts,
  getAttemptDetail,
} from '../controllers/adminController.js';
import {
  listAdminTopics,
  createTopic,
  updateTopic,
  deleteTopic,
  listQuestions,
  getQuestion,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from '../controllers/contentController.js';

const router = Router();

router.get('/stats', getDashboardStats);
router.get('/attempts', getAttempts);
router.get('/attempts/:id', getAttemptDetail);

router.get('/topics', listAdminTopics);
router.post('/topics', createTopic);
router.put('/topics/:id', updateTopic);
router.delete('/topics/:id', deleteTopic);

router.get('/questions', listQuestions);
router.get('/questions/:id', getQuestion);
router.post('/questions', createQuestion);
router.put('/questions/:id', updateQuestion);
router.delete('/questions/:id', deleteQuestion);

export default router;
