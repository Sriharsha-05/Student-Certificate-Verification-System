import { Router } from 'express';
import { getMe, login, register, updateProfile } from '../controllers/authController';
import { authenticate } from '../middleware/authMiddleware';
import { authLimiter } from '../middleware/rateLimitMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import { loginSchema, registerSchema, updateProfileSchema } from '../validators/authValidator';

const router = Router();

router.post('/register', authLimiter, validateBody(registerSchema), register);
router.post('/login', authLimiter, validateBody(loginSchema), login);
router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, validateBody(updateProfileSchema), updateProfile);

export default router;
