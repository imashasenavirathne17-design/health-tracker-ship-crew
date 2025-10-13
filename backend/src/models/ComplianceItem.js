const mongoose = require('mongoose');

const ComplianceItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    framework: { type: String, enum: ['gdpr', 'imo', 'hipaa', 'custom'], default: 'gdpr' },
    status: { type: String, enum: ['compliant', 'partial', 'non_compliant'], default: 'partial' },
    owner: { type: String, default: '' },
    requirementsMet: { type: Number, default: 0 },
    requirementsTotal: { type: Number, default: 0 },
    lastAuditAt: { type: Date },
    dueDate: { type: Date },
    notes: { type: String, default: '' },
    tags: [{ type: String }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ComplianceItem', ComplianceItemSchema);
