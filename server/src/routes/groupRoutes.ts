import { Router } from 'express';
import { protect } from '../middlewares/auth';
import { createGroup, getMyGroups, getGroup, addMember, leaveGroup } from '../controllers/groupController';
import { addExpense, getExpenses, deleteExpense } from '../controllers/expenseController';

const router = Router();
router.use(protect); // every group route needs login

router.post('/', createGroup);
router.get('/', getMyGroups);
router.get('/:id', getGroup);
router.post('/:id/members', addMember);
router.post('/:id/leave', leaveGroup);


router.post('/:id/expenses', addExpense);
router.get('/:id/expenses', getExpenses);
router.delete('/:id/expenses/:expenseId', deleteExpense);
export default router;