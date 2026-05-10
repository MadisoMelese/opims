const express = require('express');
const router = express.Router();
const { getUsers, getUser, createUser, updateUser, deactivateUser } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { audit } = require('../middleware/auditLog');

// All user management routes require administrator role
router.use(protect, authorize('administrator'));

router
  .route('/')
  .get(getUsers)
  .post(audit('CREATE_USER', 'User'), createUser);

router
  .route('/:id')
  .get(getUser)
  .put(audit('UPDATE_USER', 'User'), updateUser)
  .delete(audit('DEACTIVATE_USER', 'User'), deactivateUser);

module.exports = router;
