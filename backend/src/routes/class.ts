// backend/src/routes/class.ts
import { Router } from 'express';
import { getDepartmentClasses, createClass, updateClass, deleteClass } from '../controllers/class.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { requireHodDepartment } from '../middleware/department.middleware';

const router = Router();

router.use(authenticateToken, requireHodDepartment);

router.get('/', getDepartmentClasses);
router.post('/', createClass);
router.put('/:id', updateClass);
router.delete('/:id', deleteClass);

export default router;