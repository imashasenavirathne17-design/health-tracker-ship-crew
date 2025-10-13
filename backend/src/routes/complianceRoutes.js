const express = require('express');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/complianceController');

const router = express.Router();

router.get('/stats', authenticate, controller.stats);
router.get('/', authenticate, controller.list);
router.post('/', authenticate, controller.create);
router.get('/:id', authenticate, controller.get);
router.put('/:id', authenticate, controller.update);
router.delete('/:id', authenticate, controller.remove);

module.exports = router;
