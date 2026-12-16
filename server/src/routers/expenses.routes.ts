import { Router } from 'express';

import {
  createExpense,
  deleteExpense,
  getAllExpenses,
  updateExpense,
} from '../controllers/expenses.controller';
import { protectRoute } from '../utils/authUtils';
import { validateRequest } from '../utils/utilFunctions';
import {
  createExpenseSchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
} from '../validators/expense.validations';

const router = Router();

router.use(protectRoute);
router.get(
  '/',
  validateRequest({ query: listExpensesQuerySchema }),
  getAllExpenses,
);
router.post('/', validateRequest({ body: createExpenseSchema }), createExpense);
router.patch(
  '/:expenseId',
  validateRequest({ body: updateExpenseSchema }),
  updateExpense,
);
router.delete('/:expenseId', deleteExpense);

export default router;
