const mongoose = require('mongoose');

const RegulatoryReportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    icon: { type: String, default: 'fas fa-file-alt' },
    framework: { type: String, enum: ['gdpr','imo','hipaa','custom','general'], default: 'general' },
    dueText: { type: String, default: '' }, // e.g., "Nov 5, 2023" or "Every Monday"
    dueDate: { type: Date }, // optional specific date
    frequency: { type: String, enum: ['once','daily','weekly','monthly','quarterly','yearly','custom'], default: 'monthly' },
    enabled: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

const RegulatoryReportRunSchema = new mongoose.Schema(
  {
    reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'RegulatoryReport', required: true },
    runAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['queued','running','success','failure'], default: 'success' },
    note: { type: String, default: '' },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

const RegulatoryReport = mongoose.model('RegulatoryReport', RegulatoryReportSchema);
const RegulatoryReportRun = mongoose.model('RegulatoryReportRun', RegulatoryReportRunSchema);

module.exports = { RegulatoryReport, RegulatoryReportRun };
