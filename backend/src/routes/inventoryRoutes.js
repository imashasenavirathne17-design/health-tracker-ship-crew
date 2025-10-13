const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/inventoryController');

const router = express.Router();

// Public health check for this resource (optional)
router.get('/health', (req, res) => res.json({ status: 'ok', resource: 'inventory' }));

// All inventory routes require authentication
router.use(authenticate);

// List with filters and pagination
router.get('/', ctrl.getItems);

// Expense records endpoint
router.get('/expenses', ctrl.getExpenseRecords);

// Read one
router.get('/:id', ctrl.getItemById);

// Mutations restricted to inventory officers, health officers, and admins
router.post('/', requireRole('inventory', 'health', 'admin'), ctrl.createItem);
router.patch('/:id', requireRole('inventory', 'health', 'admin'), ctrl.updateItem);
router.delete('/:id', requireRole('inventory', 'admin'), ctrl.deleteItem);

module.exports = router;
