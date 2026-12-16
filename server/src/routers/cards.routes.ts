import { Router } from 'express';

import {
  getAllCards,
  getOverview,
  getStatements,
  saveRewardEntry,
  updateCard,
  updateStatement,
} from '../controllers/cards.controller';
import { protectRoute } from '../utils/authUtils';
import { validateRequest } from '../utils/utilFunctions';
import { rewardEntrySchema, statementSchema, updateCardSchema } from '../validators/card.validations';

const router = Router();

router.use(protectRoute);
router.get('/', getAllCards);
router.get('/overview', getOverview);
router.get('/:cardId/statements', getStatements);
router.patch('/:cardId', validateRequest({ body: updateCardSchema }), updateCard);
router.put('/:cardId/statements/:cycleEnd', validateRequest({ body: statementSchema }), updateStatement);
router.put('/:cardId/rewards/:month', validateRequest({ body: rewardEntrySchema }), saveRewardEntry);

export default router;
