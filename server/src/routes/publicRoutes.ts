import { Router } from 'express';
import { getPublicStats } from '../controllers/statsController';
import { blockchainService } from '../services/blockchainService';
import { sendSuccess } from '../utils/ApiResponse';

const router = Router();

router.get('/stats/public', getPublicStats);
router.get('/health', async (_req, res) => {
  const blockchain = await blockchainService.getHealthStatus();
  sendSuccess(res, 200, 'Service healthy', {
    status: 'UP',
    timestamp: new Date().toISOString(),
    blockchain,
  });
});

export default router;
