import { Router } from 'express';
import { register, login } from '../controllers/authController';
import { protect, AuthRequest } from '../middlewares/auth';
import User from '../models/User';

const router = Router();
router.post('/register', register);
router.post('/login', login);

// test route to check the bouncer works
router.get('/me', protect, async (req: AuthRequest, res) => {
  const user = await User.findById(req.userId).select('-passwordHash');
  res.json(user);
});

export default router;