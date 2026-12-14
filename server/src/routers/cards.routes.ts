import { Router } from 'express';

import { getAllCards } from '../controllers/cards.controller';
import { protectRoute } from '../utils/authUtils';

const router = Router();

router.use(protectRoute);
router.get('/', getAllCards);

export default router;
