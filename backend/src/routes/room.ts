// backend/src/routes/room.ts
import { Router } from 'express';
import { getAllRooms, createRoom } from '../controllers/room.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Room routes
router.get('/', getAllRooms);
router.post('/', createRoom);

export default router;