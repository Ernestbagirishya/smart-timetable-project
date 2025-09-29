// backend/src/routes/lecturer.ts
import { Router } from 'express';
import { getDepartmentLecturers, createLecturer, getAvailableLecturers } from '../controllers/lecturer.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { requireHodDepartment } from '../middleware/department.middleware';

const router = Router();

router.use(authenticateToken, requireHodDepartment);

router.get('/', getDepartmentLecturers);
router.post('/', createLecturer);
router.get('/available', getAvailableLecturers);

export default router;