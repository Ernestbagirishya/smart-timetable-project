// backend/src/routes/assignment.ts
import { Router } from 'express';
import { getDepartmentAssignments, createAssignment, deleteAssignment } from '../controllers/assignment.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { requireHodDepartment } from '../middleware/department.middleware';

const router = Router();

router.use(authenticateToken, requireHodDepartment);

router.get('/', getDepartmentAssignments);
router.post('/', createAssignment);
router.delete('/:id', deleteAssignment);

export default router;