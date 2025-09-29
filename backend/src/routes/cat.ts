import { Router } from 'express';
import { createCatPlan, getLecturerCatPlans, getPendingCatPlans, approveCatPlan } from '../controllers/cat.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { requireHodDepartment } from '../middleware/department.middleware';

const router = Router();

// Lecturer routes
router.post('/', authenticateToken, createCatPlan);
router.get('/my-plans', authenticateToken, getLecturerCatPlans);

// HOD routes
router.get('/pending', authenticateToken, requireHodDepartment, getPendingCatPlans);
router.post('/:id/approve', authenticateToken, requireHodDepartment, approveCatPlan);

export default router;