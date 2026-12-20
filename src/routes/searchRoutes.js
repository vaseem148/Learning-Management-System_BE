import { Router } from 'express';
import { globalSearch, searchFacets } from '../controllers/searchController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, globalSearch);
router.get('/facets', searchFacets);

export default router;
