const { RegulatoryReport, RegulatoryReportRun } = require('../models/RegulatoryReport');

const toDate = (value) => {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

exports.list = async (req, res) => {
  try {
    const { q, framework, enabled } = req.query;
    const filter = {};
    if (q) {
      const regex = { $regex: q, $options: 'i' };
      filter.$or = [{ title: regex }, { description: regex }];
    }
    if (framework && framework !== 'all') filter.framework = framework;
    if (enabled !== undefined) filter.enabled = enabled === 'true' || enabled === true;

    const items = await RegulatoryReport.find(filter).sort({ updatedAt: -1 }).lean();
    const total = await RegulatoryReport.countDocuments(filter);
    res.json({ items, total });
  } catch (err) {
    console.error('regulatoryReports.list error', err);
    res.status(500).json({ message: 'Failed to list reports' });
  }
};

exports.get = async (req, res) => {
  try {
    const doc = await RegulatoryReport.findById(req.params.id).lean();
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    console.error('regulatoryReports.get error', err);
    res.status(500).json({ message: 'Failed to get report' });
  }
};

exports.create = async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.title) return res.status(400).json({ message: 'Title is required' });
    const payload = {
      title: b.title,
      description: b.description || '',
      icon: b.icon || 'fas fa-file-alt',
      framework: b.framework || 'general',
      dueText: b.dueText || '',
      dueDate: toDate(b.dueDate),
      frequency: b.frequency || 'monthly',
      enabled: b.enabled !== undefined ? !!b.enabled : true,
      createdBy: req.user?.id || null,
      updatedBy: req.user?.id || null,
    };
    const doc = await RegulatoryReport.create(payload);
    res.status(201).json(doc);
  } catch (err) {
    console.error('regulatoryReports.create error', err);
    res.status(500).json({ message: 'Failed to create report' });
  }
};

exports.update = async (req, res) => {
  try {
    const b = req.body || {};
    const payload = {
      title: b.title,
      description: b.description,
      icon: b.icon,
      framework: b.framework,
      dueText: b.dueText,
      dueDate: toDate(b.dueDate),
      frequency: b.frequency,
      enabled: b.enabled,
      updatedBy: req.user?.id || null,
    };
    Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);
    const doc = await RegulatoryReport.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    console.error('regulatoryReports.update error', err);
    res.status(500).json({ message: 'Failed to update report' });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await RegulatoryReport.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('regulatoryReports.remove error', err);
    res.status(500).json({ message: 'Failed to delete report' });
  }
};

exports.listRuns = async (req, res) => {
  try {
    const { reportId } = req.params;
    const runs = await RegulatoryReportRun.find({ reportId }).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ items: runs });
  } catch (err) {
    console.error('regulatoryReports.listRuns error', err);
    res.status(500).json({ message: 'Failed to list runs' });
  }
};

exports.runNow = async (req, res) => {
  try {
    const { id } = req.params;
    const exists = await RegulatoryReport.findById(id).lean();
    if (!exists) return res.status(404).json({ message: 'Report not found' });
    const run = await RegulatoryReportRun.create({ reportId: id, status: 'success', note: 'Manual run', triggeredBy: req.user?.id || null });
    res.status(201).json(run);
  } catch (err) {
    console.error('regulatoryReports.runNow error', err);
    res.status(500).json({ message: 'Failed to trigger report' });
  }
};
