import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import {
  getMe,
  loginUser,
  logout,
  signupUser,
} from '../controllers/auth.controller';
import { protectRoute } from '../utils/authUtils';
import { validateRequest } from '../utils/utilFunctions';
import { loginSchema, signupSchema } from '../validators/auth.validations';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many login attempts. Please try again in 15 minutes.',
  },
});

router.post(
  '/login',
  authLimiter,
  validateRequest({ body: loginSchema }),
  loginUser,
);
router.post(
  '/signup',
  authLimiter,
  validateRequest({ body: signupSchema }),
  signupUser,
);
router.post('/logout', logout);

router.get('/me', protectRoute, getMe);

export default router;
