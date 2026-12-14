import { Router } from 'express';

import { downloadWeeklyPdf, weeklyCron } from '../controllers/reports.controller';
import { protectRoute } from '../utils/authUtils';

const router = Router();

router.get('/weekly/cron', weeklyCron);

router.get('/weekly/pdf', protectRoute, downloadWeeklyPdf);

export default router;
