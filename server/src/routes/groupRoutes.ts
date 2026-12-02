import { Router } from 'express';
import { protect } from '../middlewares/auth';
import { createGroup, getMyGroups, getGroup, addMember, leaveGroup } from '../controllers/groupController';

const router = Router();
router.use(protect); // every group route needs login

router.post('/', createGroup);
router.get('/', getMyGroups);
router.get('/:id', getGroup);
router.post('/:id/members', addMember);
router.post('/:id/leave', leaveGroup);
export default router;