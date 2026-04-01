const express = require('express');
const { query } = require('express-validator');
const {
  getSummary,
  getCategoryTotals,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
} = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/authenticate');
const { analystOrAdmin, anyRole } = require('../middleware/authorize');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/summary', anyRole, getSummary);
router.get('/recent', anyRole, [query('limit').optional().isInt({ min: 1, max: 50 })], validate, getRecentActivity);

router.get('/category-totals', analystOrAdmin, [query('type').optional().isIn(['income', 'expense'])], validate, getCategoryTotals);
router.get('/monthly-trends', analystOrAdmin, [query('year').optional().isInt({ min: 2000, max: 2100 })], validate, getMonthlyTrends);
router.get('/weekly-trends', analystOrAdmin, getWeeklyTrends);

module.exports = router;
