const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    userName: { type: String, default: '' },
    role: { type: String, default: '' },
    action: { type: String, required: true, enum: ['login','create','update','delete','access','other'], default: 'other' },
    resourceType: { type: String, default: '' },
    resourceId: { type: String, default: '' },
    resourceLabel: { type: String, default: '' },
    ip: { type: String, default: '' },
    status: { type: String, enum: ['success','failure','info'], default: 'success' },
    meta: { type: Object, default: {} },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ action: 1, createdAt: -1 });
AuditLogSchema.index({ userName: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
