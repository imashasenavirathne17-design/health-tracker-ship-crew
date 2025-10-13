const ComplianceItem = require('../models/ComplianceItem');

const toDate = (value) => {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const toArray = (v) => {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (typeof v === 'string') return v.split(',').map((x) => x.trim()).filter(Boolean);
  return [];
};

exports.list = async (req, res) => {
  try {
    const { q, framework, status } = req.query;
    const filter = {};
    if (q) {
      const regex = { $regex: q, $options: 'i' };
      filter.$or = [{ title: regex }, { owner: regex }, { tags: regex }];
    }
    if (framework && framework !== 'all') filter.framework = framework;
    if (status && status !== 'all') filter.status = status;

    const items = await ComplianceItem.find(filter).sort({ updatedAt: -1 }).lean();
    const total = await ComplianceItem.countDocuments(filter);
    return res.json({ items, total });
  } catch (err) {
    console.error('compliance.list error', err);
    return res.status(500).json({ message: 'Failed to list compliance items' });
  }
};

exports.get = async (req, res) => {
  try {
    const item = await ComplianceItem.findById(req.params.id).lean();
    if (!item) return res.status(404).json({ message: 'Not found' });
    return res.json(item);
  } catch (err) {
    console.error('compliance.get error', err);
    return res.status(500).json({ message: 'Failed to get compliance item' });
  }
};

exports.create = async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.title) return res.status(400).json({ message: 'Title is required' });
    const payload = {
      title: body.title,
      framework: body.framework || 'gdpr',
      status: body.status || 'partial',
      owner: body.owner || '',
      requirementsMet: Number(body.requirementsMet) || 0,
      requirementsTotal: Number(body.requirementsTotal) || 0,
      lastAuditAt: toDate(body.lastAuditAt),
      dueDate: toDate(body.dueDate),
      notes: body.notes || '',
      tags: toArray(body.tags),
      createdBy: req.user?.id || null,
      updatedBy: req.user?.id || null,
    };
    const item = await ComplianceItem.create(payload);
    return res.status(201).json(item);
  } catch (err) {
    console.error('compliance.create error', err);
    return res.status(500).json({ message: 'Failed to create compliance item' });
  }
};

exports.update = async (req, res) => {
  try {
    const body = req.body || {};
    const payload = {
      title: body.title,
      framework: body.framework,
      status: body.status,
      owner: body.owner,
      requirementsMet: body.requirementsMet,
      requirementsTotal: body.requirementsTotal,
      lastAuditAt: toDate(body.lastAuditAt),
      dueDate: toDate(body.dueDate),
      notes: body.notes,
      tags: body.tags,
      updatedBy: req.user?.id || null,
    };
    Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);

    const item = await ComplianceItem.findByIdAndUpdate(
      req.params.id,
      payload,
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: 'Not found' });
    return res.json(item);
  } catch (err) {
    console.error('compliance.update error', err);
    return res.status(500).json({ message: 'Failed to update compliance item' });
  }
};

exports.remove = async (req, res) => {
  try {
    const item = await ComplianceItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Not found' });
    return res.json({ success: true });
  } catch (err) {
    console.error('compliance.remove error', err);
    return res.status(500).json({ message: 'Failed to delete compliance item' });
  }
};

exports.stats = async (req, res) => {
  try {
    const total = await ComplianceItem.countDocuments();
    const compliant = await ComplianceItem.countDocuments({ status: 'compliant' });
    const partial = await ComplianceItem.countDocuments({ status: 'partial' });
    const nonCompliant = await ComplianceItem.countDocuments({ status: 'non_compliant' });
    return res.json({ total, compliant, partial, nonCompliant });
  } catch (err) {
    console.error('compliance.stats error', err);
    return res.status(500).json({ message: 'Failed to get compliance stats' });
  }
};
