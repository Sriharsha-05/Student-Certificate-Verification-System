import { Router } from 'express';
import {
  getDashboardAnalytics,
  listAdminCertificates,
  listStudents,
  listTransactions,
} from '../controllers/adminController';
import { authenticate } from '../middleware/authMiddleware';
import { authorizeRoles } from '../middleware/roleMiddleware';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/analytics', getDashboardAnalytics);
router.get('/certificates', listAdminCertificates);
router.get('/students', listStudents);
router.get('/transactions', listTransactions);

export default router;
