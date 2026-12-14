import { Router } from 'express';

import {
  createFriend,
  getFriends,
  getFriendShares,
  settleFriend,
  updateShare,
} from '../controllers/friends.controller';
import { protectRoute } from '../utils/authUtils';
import { validateRequest } from '../utils/utilFunctions';
import { createFriendSchema, updateShareSchema } from '../validators/friend.validations';

const router = Router();

router.use(protectRoute);
router.get('/', getFriends);
router.post('/', validateRequest({ body: createFriendSchema }), createFriend);
router.patch('/shares/:shareId', validateRequest({ body: updateShareSchema }), updateShare);
router.get('/:friendId/shares', getFriendShares);
router.post('/:friendId/settle', settleFriend);

export default router;
