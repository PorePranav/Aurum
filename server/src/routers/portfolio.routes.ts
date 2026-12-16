import { Router } from 'express';

import {
  createHolding,
  deleteSnapshot,
  getPortfolio,
  saveSnapshot,
  updateHolding,
} from '../controllers/portfolio.controller';
import { protectRoute } from '../utils/authUtils';
import { validateRequest } from '../utils/utilFunctions';
import { createHoldingSchema, snapshotSchema, updateHoldingSchema } from '../validators/portfolio.validations';

const router = Router();

router.use(protectRoute);
router.get('/', getPortfolio);
router.post('/holdings', validateRequest({ body: createHoldingSchema }), createHolding);
router.patch('/holdings/:id', validateRequest({ body: updateHoldingSchema }), updateHolding);
router.put('/snapshots/:month', validateRequest({ body: snapshotSchema }), saveSnapshot);
router.delete('/snapshots/:month', deleteSnapshot);

export default router;
