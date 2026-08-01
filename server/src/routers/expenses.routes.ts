import { Router } from 'express';

import {
  createExpense,
  getAllExpenses,
  updateExpense,
} from '../controllers/expenses.controller';
import { protectRoute } from '../utils/authUtils';
import { validateRequest } from '../utils/utilFunctions';
import { createExpenseSchema, updateExpenseSchema } from '../validators/expense.validations';

const router = Router();

router.use(protectRoute);
router.get('/', getAllExpenses);
router.post('/', validateRequest({ body: createExpenseSchema }), createExpense);
router.patch('/:expenseId', validateRequest({body: updateExpenseSchema}), updateExpense)

export default router;
