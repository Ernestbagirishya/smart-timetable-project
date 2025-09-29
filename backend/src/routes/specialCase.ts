import { Router } from 'express';
import { createSpecialCase, getStudentSpecialCases, getCourseSpecialCases } from '../controllers/specialCase.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

// Student routes
router.post('/', createSpecialCase);
router.get('/my-cases', getStudentSpecialCases);

// Lecturer routes
router.get('/course/:courseId', getCourseSpecialCases);

export default router;