const express = require('express');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/auditLogController');

const router = express.Router();

router.get('/', authenticate, controller.list);
router.post('/', authenticate, controller.create);
router.put('/:id', authenticate, controller.update);
router.delete('/:id', authenticate, controller.remove);
router.get('/export/csv', authenticate, controller.exportCsv);

module.exports = router;
