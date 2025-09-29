import { Router } from 'express';
import { registerStudent, getStudentTimetable } from '../controllers/student.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// Public route - student registration
router.post('/register', registerStudent);

// Protected routes
router.get('/:studentId/timetable/:roundId', authenticateToken, getStudentTimetable);

export default router;