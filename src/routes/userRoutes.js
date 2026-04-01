const express = require('express');
const { body, param } = require('express-validator');
const { getAllUsers, getUserById, updateUser, deleteUser } = require('../controllers/userController');
const { authenticate } = require('../middleware/authenticate');
const { adminOnly } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { ROLES } = require('../models/User');

const router = express.Router();

router.use(authenticate, adminOnly);

router.get('/', getAllUsers);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validate,
  getUserById
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('role').optional().isIn(Object.values(ROLES)).withMessage('Invalid role'),
    body('status').optional().isIn(['active', 'inactive']).withMessage('Status must be active or inactive'),
    body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
  ],
  validate,
  updateUser
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validate,
  deleteUser
);

module.exports = router;
