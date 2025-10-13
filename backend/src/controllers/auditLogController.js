const AuditLog = require('../models/AuditLog');
const { Parser } = require('@json2csv/plainjs');

const toDate = (value) => {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

exports.list = async (req, res) => {
  try {
    const {
      q,
      action,
      user,
      from,
      to,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};
    if (q) {
      const regex = { $regex: q, $options: 'i' };
      filter.$or = [
        { userName: regex },
        { role: regex },
        { resourceType: regex },
        { resourceId: regex },
        { resourceLabel: regex },
        { action: regex },
      ];
    }
    if (action && action !== 'all') filter.action = action;
    if (user) filter.userName = { $regex: user, $options: 'i' };

    const fromDate = toDate(from);
    const toDateVal = toDate(to);
    if (fromDate || toDateVal) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = fromDate;
      if (toDateVal) filter.createdAt.$lte = toDateVal;
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const perPage = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);

    const [items, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * perPage)
        .limit(perPage)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return res.json({ items, total, page: pageNum, pages: Math.ceil(total / perPage) });
  } catch (err) {
    console.error('auditLog.list error', err);
    return res.status(500).json({ message: 'Failed to list audit logs' });
  }
};

exports.create = async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.action) return res.status(400).json({ message: 'action is required' });
    const payload = {
      userId: body.userId || req.user?.id || null,
      userName: body.userName || req.user?.fullName || '',
      role: body.role || req.user?.role || '',
      action: body.action,
      resourceType: body.resourceType || '',
      resourceId: body.resourceId || '',
      resourceLabel: body.resourceLabel || '',
      ip: req.ip || body.ip || '',
      status: body.status || 'success',
      meta: body.meta || {},
      createdBy: req.user?.id || null,
      updatedBy: req.user?.id || null,
    };
    const customCreatedAt = toDate(body.createdAt || body.timestamp);
    if (customCreatedAt) payload.createdAt = customCreatedAt;
    const doc = await AuditLog.create(payload);
    return res.status(201).json(doc);
  } catch (err) {
    console.error('auditLog.create error', err);
    return res.status(500).json({ message: 'Failed to create audit log' });
  }
};

exports.update = async (req, res) => {
  try {
    const body = req.body || {};
    const payload = {
      userName: body.userName,
      role: body.role,
      action: body.action,
      resourceType: body.resourceType,
      resourceId: body.resourceId,
      resourceLabel: body.resourceLabel,
      status: body.status,
      meta: body.meta,
      ip: body.ip,
      updatedBy: req.user?.id || null,
    };
    const ts = toDate(body.createdAt || body.timestamp);
    if (ts) payload.createdAt = ts;
    Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);
    const doc = await AuditLog.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    return res.json(doc);
  } catch (err) {
    console.error('auditLog.update error', err);
    return res.status(500).json({ message: 'Failed to update audit log' });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await AuditLog.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    return res.json({ success: true });
  } catch (err) {
    console.error('auditLog.remove error', err);
    return res.status(500).json({ message: 'Failed to delete audit log' });
  }
};

exports.exportCsv = async (req, res) => {
  try {
    // reuse list filter logic but fetch all (cap to 10k)
    const { q, action, user, from, to } = req.query;
    const filter = {};
    if (q) {
      const regex = { $regex: q, $options: 'i' };
      filter.$or = [
        { userName: regex },
        { role: regex },
        { resourceType: regex },
        { resourceId: regex },
        { resourceLabel: regex },
        { action: regex },
      ];
    }
    if (action && action !== 'all') filter.action = action;
    if (user) filter.userName = { $regex: user, $options: 'i' };
    const fromDate = toDate(from);
    const toDateVal = toDate(to);
    if (fromDate || toDateVal) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = fromDate;
      if (toDateVal) filter.createdAt.$lte = toDateVal;
    }

    const items = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(10000).lean();
    const fields = [
      { label: 'Log ID', value: (row) => String(row._id) },
      { label: 'User Name', value: 'userName' },
      { label: 'Role', value: 'role' },
      { label: 'Action', value: 'action' },
      { label: 'Affected Record', value: (r) => `${r.resourceType} ${r.resourceId} ${r.resourceLabel}`.trim() },
      { label: 'Timestamp', value: (r) => new Date(r.createdAt).toISOString() },
      { label: 'Status', value: 'status' },
      { label: 'IP', value: 'ip' },
    ];
    const parser = new Parser({ fields });
    const csv = parser.parse(items);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="audit-logs.csv"');
    return res.send(csv);
  } catch (err) {
    console.error('auditLog.exportCsv error', err);
    return res.status(500).json({ message: 'Failed to export CSV' });
  }
};
