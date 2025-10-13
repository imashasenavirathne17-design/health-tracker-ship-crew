const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/regulatoryReportController');

const router = express.Router();

// All regulatory report routes require admin by default
router.use(authenticate, requireRole('admin'));

router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.get('/:id', ctrl.get);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

// Runs / history and trigger
router.get('/:reportId/runs', ctrl.listRuns);
router.post('/:id/run', ctrl.runNow);

module.exports = router;
