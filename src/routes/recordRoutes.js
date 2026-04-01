const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getRecords,
  getRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
} = require('../controllers/recordController');
const { authenticate } = require('../middleware/authenticate');
const { adminOnly, anyRole } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { CATEGORIES } = require('../models/Record');

const router = express.Router();

router.use(authenticate);

const recordBodyValidation = [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('category')
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO 8601 date'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
];

router.get(
  '/',
  [
    query('type').optional().isIn(['income', 'expense']),
    query('category').optional().isIn(CATEGORIES),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('minAmount').optional().isFloat({ min: 0 }),
    query('maxAmount').optional().isFloat({ min: 0 }),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('sortBy').optional().isIn(['date', 'amount', 'createdAt']),
    query('sortOrder').optional().isIn(['asc', 'desc']),
  ],
  validate,
  anyRole,
  getRecords
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid record ID')],
  validate,
  anyRole,
  getRecordById
);

router.post('/', recordBodyValidation, validate, adminOnly, createRecord);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid record ID'),
    body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
    body('type').optional().isIn(['income', 'expense']),
    body('category').optional().isIn(CATEGORIES),
    body('date').optional().isISO8601(),
    body('notes').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  adminOnly,
  updateRecord
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid record ID')],
  validate,
  adminOnly,
  deleteRecord
);

module.exports = router;
