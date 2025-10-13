import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import { clearSession, getUser } from '../../lib/token';
import './adminCompliance.css';
import api from '../../lib/api';

export default function AdminCompliance() {
  const navigate = useNavigate();
  const user = getUser();

  useEffect(() => {
    let timer = setTimeout(() => { clearSession(); navigate('/login'); }, 30 * 60 * 1000);
    const reset = () => { clearTimeout(timer); timer = setTimeout(() => { clearSession(); navigate('/login'); }, 30 * 60 * 1000); };
    window.addEventListener('mousemove', reset);
    window.addEventListener('keydown', reset);
    return () => { clearTimeout(timer); window.removeEventListener('mousemove', reset); window.removeEventListener('keydown', reset); };
  }, [navigate]);

  const [progress, setProgress] = useState(87);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeFramework, setActiveFramework] = useState('gdpr');
  const [activePage, setActivePage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ total: 0, compliant: 0, partial: 0, nonCompliant: 0 });
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ framework: 'all', status: 'all', q: '' });
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  // Audit logs state
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const auditLimit = 10;
  const [createAuditOpen, setCreateAuditOpen] = useState(false);
  const [createAuditSaving, setCreateAuditSaving] = useState(false);
  const [createAuditForm, setCreateAuditForm] = useState({
    timestamp: '',
    userId: '',
    userName: '',
    action: 'other',
    resource: '',
    status: 'success'
  });
  const [createAuditErrors, setCreateAuditErrors] = useState({});
  const [usersLoading, setUsersLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [editAuditOpen, setEditAuditOpen] = useState(false);
  const [editAuditSaving, setEditAuditSaving] = useState(false);
  const [editAuditId, setEditAuditId] = useState(null);
  const [editAuditForm, setEditAuditForm] = useState({
    timestamp: '',
    userName: '',
    action: 'other',
    resourceLabel: '',
    ip: '',
    status: 'success'
  });
  const [exportFrom, setExportFrom] = useState('');
  const [exportTo, setExportTo] = useState('');
  const [exportLoading, setExportLoading] = useState(false);
  // Regulatory reports state
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportEditingId, setReportEditingId] = useState(null);
  const [reportForm, setReportForm] = useState({
    title: '',
    description: '',
    icon: 'fas fa-file-alt',
    framework: 'general',
    dueText: '',
    dueDate: '',
    frequency: 'monthly',
    enabled: true,
  });
  const [runsModalOpen, setRunsModalOpen] = useState(false);
  const [reportRuns, setReportRuns] = useState([]);

  const openCreateAudit = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
    setCreateAuditForm((f) => ({ ...f, timestamp: ts }));
    loadUsers('');
    setCreateAuditOpen(true);
  };
  const loadUsers = async (q) => {
    try {
      setUsersLoading(true);
      const params = { page: 1, limit: 50 };
      if (q) params.q = q;
      const { data } = await api.get('/users', { params });
      setUsers(Array.isArray(data?.items) ? data.items : []);
    } catch {
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  };
  const [form, setForm] = useState({
    title: '',
    framework: 'gdpr',
    status: 'partial',
    owner: '',
    requirementsMet: 0,
    requirementsTotal: 0,
    lastAuditAt: '',
    dueDate: '',
    notes: '',
    tags: ''
  });


  // Ensure modal starts closed on mount (guards against HMR/state persistence)
  useEffect(() => {
    setModalOpen(false);
  }, []);

  const onLogout = () => { clearSession(); navigate('/login'); };

  const refreshCompliance = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setProgress((p) => (p < 89 ? 89 : p));
      alert('Compliance status refreshed!');
    }, 1500);
  };

  const submitCreateAuditLog = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!createAuditForm.userId) errs.userId = 'Please select a user';
    if (!createAuditForm.action) errs.action = 'Action is required';
    if (!createAuditForm.status) errs.status = 'Status is required';
    if (createAuditForm.timestamp) {
      const d = new Date(createAuditForm.timestamp);
      if (isNaN(d.getTime())) errs.timestamp = 'Invalid timestamp';
      else if (d.getTime() > Date.now()) errs.timestamp = 'Timestamp cannot be in the future';
    }
    setCreateAuditErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      setCreateAuditSaving(true);
      const payload = {
        userId: createAuditForm.userId || undefined,
        userName: createAuditForm.userName,
        role: users.find(u => u._id === createAuditForm.userId)?.role,
        action: createAuditForm.action,
        resourceLabel: createAuditForm.resource,
        status: createAuditForm.status,
        timestamp: createAuditForm.timestamp || undefined,
      };
      await api.post('/admin/audit-logs', payload);
      setCreateAuditOpen(false);
      setCreateAuditForm({ timestamp: '', userId: '', userName: '', action: 'other', resource: '', status: 'success' });
      setCreateAuditErrors({});
      await loadAuditLogs({ page: 1, q: searchTerm });
      setAuditPage(1);
    } catch (err) {
      alert('Failed to create audit log');
    } finally {
      setCreateAuditSaving(false);
    }
  };

  // Audit logs fetch
  const loadAuditLogs = async ({ page, q }) => {
    try {
      setAuditLoading(true);
      setAuditError('');
      const params = { page, limit: auditLimit };
      if (q) params.q = q;
      const { data } = await api.get('/admin/audit-logs', { params });
      setAuditLogs(Array.isArray(data?.items) ? data.items : []);
      setAuditTotal(Number(data?.total) || 0);
      setAuditPage(Number(data?.page) || page);
    } catch (e) {
      setAuditError('Failed to load audit logs');
    } finally {
      setAuditLoading(false);
    }
  };

  const openEditAudit = (row) => {
    setEditAuditId(row?._id || null);
    const toLocalInput = (d) => {
      if (!d) return '';
      const date = new Date(d);
      if (isNaN(date.getTime())) return '';
      const pad = (n) => String(n).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    };
    setEditAuditForm({
      timestamp: toLocalInput(row?.createdAt),
      userName: row?.userName || '',
      action: row?.action || 'other',
      resourceLabel: [row?.resourceType, row?.resourceId || '', row?.resourceLabel || ''].filter(Boolean).join(' '),
      ip: row?.ip || '',
      status: row?.status || 'success',
    });
    setEditAuditOpen(true);
  };

  const submitEditAuditLog = async (e) => {
    e.preventDefault();
    if (!editAuditId) return;
    try {
      setEditAuditSaving(true);
      const payload = {
        userName: editAuditForm.userName,
        action: editAuditForm.action,
        resourceLabel: editAuditForm.resourceLabel,
        ip: editAuditForm.ip,
        status: editAuditForm.status,
        timestamp: editAuditForm.timestamp || undefined,
      };
      await api.put(`/admin/audit-logs/${editAuditId}`, payload);
      setEditAuditOpen(false);
      await loadAuditLogs({ page: auditPage, q: searchTerm });
    } catch (err) {
      alert('Failed to update audit log');
    } finally {
      setEditAuditSaving(false);
    }
  };

  const generateAuditExport = async () => {
    try {
      setExportLoading(true);
      const params = {
        q: searchTerm || undefined,
        from: exportFrom || undefined,
        to: exportTo || undefined,
      };
      const res = await api.get('/admin/audit-logs/export/csv', { params, responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'audit-logs.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setModalOpen(false);
    } catch (e) {
      alert('Failed to export CSV');
    } finally {
      setExportLoading(false);
    }
  };

  const deleteAuditLog = async (id) => {
    if (!window.confirm('Delete this audit log entry?')) return;
    try {
      setAuditLoading(true);
      setAuditError('');
      await api.delete(`/admin/audit-logs/${id}`);
      await loadAuditLogs({ page: auditPage, q: searchTerm });
    } catch (e) {
      setAuditError('Failed to delete audit log');
    } finally {
      setAuditLoading(false);
    }
  };

  const loadItems = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        q: filters.q || undefined,
        framework: filters.framework !== 'all' ? filters.framework : undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
      };
      const { data } = await api.get('/admin/compliance', { params });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
    } catch (e) {
      setError('Failed to load compliance items');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const { data } = await api.get('/admin/compliance/stats');
      setStats({
        total: Number(data?.total) || 0,
        compliant: Number(data?.compliant) || 0,
        partial: Number(data?.partial) || 0,
        nonCompliant: Number(data?.nonCompliant) || 0,
      });
    } catch {
      /* noop */
    }
  };

  useEffect(() => {
    loadItems();
    loadStats();
    loadAuditLogs({ page: 1, q: '' });
    loadReports();
  }, []);

  useEffect(() => {
    if (createAuditOpen) {
      loadUsers('');
    }
  }, [createAuditOpen]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ title: '', framework: activeFramework || 'gdpr', status: 'partial', owner: '', requirementsMet: 0, requirementsTotal: 0, lastAuditAt: '', dueDate: '', notes: '', tags: '' });
    setEditorOpen(true);
  };

  const openEdit = (it) => {
    setEditingId(it?._id);
    setForm({
      title: it?.title || '',
      framework: it?.framework || 'gdpr',
      status: it?.status || 'partial',
      owner: it?.owner || '',
      requirementsMet: it?.requirementsMet ?? 0,
      requirementsTotal: it?.requirementsTotal ?? 0,
      lastAuditAt: it?.lastAuditAt ? String(it.lastAuditAt).slice(0,10) : '',
      dueDate: it?.dueDate ? String(it.dueDate).slice(0,10) : '',
      notes: it?.notes || '',
      tags: Array.isArray(it?.tags) ? it.tags.join(', ') : ''
    });
    setEditorOpen(true);
  };

  // Regulatory Reports CRUD
  const loadReports = async () => {
    try {
      setReportsLoading(true);
      const { data } = await api.get('/admin/reports');
      setReports(Array.isArray(data?.items) ? data.items : []);
    } catch (e) {
      // noop
    } finally {
      setReportsLoading(false);
    }
  };

  const openReportCreate = () => {
    setReportEditingId(null);
    const fw = ['gdpr','imo','hipaa','custom','general'].includes((activeFramework||'').toLowerCase()) ? (activeFramework||'general') : 'general';
    setReportForm({ title: '', description: '', icon: 'fas fa-file-alt', framework: fw, dueText: '', dueDate: '', frequency: 'monthly', enabled: true });
    setReportModalOpen(true);
  };

  const openReportEdit = (r) => {
    setReportEditingId(r?._id);
    setReportForm({
      title: r?.title || '',
      description: r?.description || '',
      icon: r?.icon || 'fas fa-file-alt',
      framework: r?.framework || 'general',
      dueText: r?.dueText || '',
      dueDate: r?.dueDate ? String(r.dueDate).slice(0,10) : '',
      frequency: r?.frequency || 'monthly',
      enabled: !!r?.enabled,
    });
    setReportModalOpen(true);
  };

  const submitReportForm = async (e) => {
    e.preventDefault();
    const payload = {
      title: reportForm.title,
      description: reportForm.description,
      icon: reportForm.icon,
      framework: reportForm.framework,
      dueText: reportForm.dueText,
      dueDate: reportForm.dueDate || undefined,
      frequency: reportForm.frequency,
      enabled: reportForm.enabled,
    };
    try {
      if (reportEditingId) {
        await api.put(`/admin/reports/${reportEditingId}`, payload);
      } else {
        await api.post('/admin/reports', payload);
      }
      setReportModalOpen(false);
      await loadReports();
    } catch (err) {
      alert('Failed to save report');
    }
  };

  const deleteReport = async (id) => {
    if (!window.confirm('Delete this report?')) return;
    try {
      await api.delete(`/admin/reports/${id}`);
      await loadReports();
    } catch (e) {
      alert('Failed to delete report');
    }
  };

  const generateReport = async (id) => {
    try {
      await api.post(`/admin/reports/${id}/run`);
      alert('Report has been triggered');
    } catch (e) {
      alert('Failed to trigger report');
    }
  };

  const viewReportHistory = async (id) => {
    try {
      const { data } = await api.get(`/admin/reports/${id}/runs`);
      setReportRuns(Array.isArray(data?.items) ? data.items : []);
      setRunsModalOpen(true);
    } catch (e) {
      alert('Failed to load history');
    }
  };

  // Modal UX: close Report modal with Escape
  useEffect(() => {
    if (!reportModalOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setReportModalOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reportModalOpen]);

  const submitForm = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      framework: form.framework,
      status: form.status,
      owner: form.owner,
      requirementsMet: Number(form.requirementsMet),
      requirementsTotal: Number(form.requirementsTotal),
      lastAuditAt: form.lastAuditAt || undefined,
      dueDate: form.dueDate || undefined,
      notes: form.notes,
      tags: form.tags,
    };
    try {
      setLoading(true);
      setError('');
      if (editingId) {
        await api.put(`/admin/compliance/${editingId}`, payload);
      } else {
        await api.post('/admin/compliance', payload);
      }
      setEditorOpen(false);
      await loadItems();
      await loadStats();
    } catch (err) {
      setError('Failed to save compliance item');
    } finally {
      setLoading(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this compliance item?')) return;
    try {
      setLoading(true);
      setError('');
      await api.delete(`/admin/compliance/${id}`);
      await loadItems();
      await loadStats();
    } catch {
      setError('Failed to delete compliance item');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-dashboard admin-compliance">
      <div className="dashboard-container">
        <AdminSidebar onLogout={onLogout} />

        <main className="main-content">
          <div className="header">
            <h2>Compliance & Audit</h2>
            <div className="user-info">
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.fullName || 'Admin User')}&background=8338ec&color=fff`} alt="User" />
              <div>
                <div>{user?.fullName || 'Sarah Johnson'}</div>
                <small>Administrator</small>
              </div>

      {/* Edit Audit Log Modal */}
      <div className={`modal ${editAuditOpen ? 'open' : ''}`} onClick={(e) => { if (e.target.classList.contains('modal')) setEditAuditOpen(false); }}>
        <div className="modal-content">
          <div className="modal-header">
            <div className="modal-title">Edit Audit Log</div>
            <button className="close-modal" onClick={() => setEditAuditOpen(false)}>&times;</button>
          </div>
          <form onSubmit={submitEditAuditLog}>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Timestamp</label>
                  <input type="datetime-local" className="form-control" value={editAuditForm.timestamp} onChange={(e)=> setEditAuditForm((f)=> ({ ...f, timestamp: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">User Name</label>
                  <input className="form-control" value={editAuditForm.userName} onChange={(e)=> setEditAuditForm((f)=> ({ ...f, userName: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Action</label>
                  <select className="form-control" value={editAuditForm.action} onChange={(e)=> setEditAuditForm((f)=> ({ ...f, action: e.target.value }))}>
                    <option value="login">login</option>
                    <option value="create">create</option>
                    <option value="update">update</option>
                    <option value="delete">delete</option>
                    <option value="access">access</option>
                    <option value="other">other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={editAuditForm.status} onChange={(e)=> setEditAuditForm((f)=> ({ ...f, status: e.target.value }))}>
                    <option value="success">success</option>
                    <option value="failure">failure</option>
                    <option value="info">info</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Resource</label>
                  <input className="form-control" value={editAuditForm.resourceLabel} onChange={(e)=> setEditAuditForm((f)=> ({ ...f, resourceLabel: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">IP Address</label>
                  <input className="form-control" value={editAuditForm.ip} onChange={(e)=> setEditAuditForm((f)=> ({ ...f, ip: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setEditAuditOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={editAuditSaving}><i className="fas fa-save"></i> {editAuditSaving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </form>
        </div>
      </div>
              <div className="status-badge status-active">Active</div>
            </div>
          </div>

      <div className={`modal ${createAuditOpen ? 'open' : ''}`} onClick={(e) => { if (e.target.classList.contains('modal')) setCreateAuditOpen(false); }}>
        <div className="modal-content">
          <div className="modal-header">
            <div className="modal-title">New Audit Log</div>
            <button className="close-modal" onClick={() => setCreateAuditOpen(false)}>&times;</button>
          </div>
          <form onSubmit={submitCreateAuditLog}>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Timestamp</label>
                  <input type="datetime-local" className="form-control" value={createAuditForm.timestamp} onChange={(e)=> { setCreateAuditForm((f)=> ({ ...f, timestamp: e.target.value })); setCreateAuditErrors((er)=> ({ ...er, timestamp: undefined })); }} />
                  {createAuditErrors.timestamp && (<small style={{ color: '#b3202c' }}>{createAuditErrors.timestamp}</small>)}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group" style={{ width: '100%' }}>
                  <label className="form-label">User</label>
                  <div className="form-row">
                    <div className="form-group" style={{ flex: 1 }}>
                      <select className="form-control" value={createAuditForm.userId} onChange={(e)=> {
                        const id = e.target.value;
                        const u = users.find(x => x._id === id);
                        setCreateAuditForm((f)=> ({ ...f, userId: id, userName: u?.fullName || '' }));
                        setCreateAuditErrors((er)=> ({ ...er, userId: undefined }));
                      }}>
                        <option value="">Select a user...</option>
                        {users.map(u => (
                          <option key={u._id} value={u._id}>{u.fullName} ({u.email})</option>
                        ))}
                      </select>
                      {usersLoading && <small>Loading users...</small>}
                      {createAuditErrors.userId && (<small style={{ color: '#b3202c', display: 'block' }}>{createAuditErrors.userId}</small>)}
                    </div>
                  </div>
                  {!!createAuditForm.userId && (
                    <div style={{ marginTop: 6 }}>
                      <small>Selected Crew ID: {users.find(u => u._id === createAuditForm.userId)?.crewId || '—'}</small>
                    </div>
                  )}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Action</label>
                  <select className="form-control" value={createAuditForm.action} onChange={(e)=> { setCreateAuditForm((f)=> ({ ...f, action: e.target.value })); setCreateAuditErrors((er)=> ({ ...er, action: undefined })); }}>
                    <option value="login">login</option>
                    <option value="create">create</option>
                    <option value="update">update</option>
                    <option value="delete">delete</option>
                    <option value="access">access</option>
                    <option value="other">other</option>
                  </select>
                  {createAuditErrors.action && (<small style={{ color: '#b3202c' }}>{createAuditErrors.action}</small>)}
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={createAuditForm.status} onChange={(e)=> { setCreateAuditForm((f)=> ({ ...f, status: e.target.value })); setCreateAuditErrors((er)=> ({ ...er, status: undefined })); }}>
                    <option value="success">success</option>
                    <option value="failure">failure</option>
                    <option value="info">info</option>
                  </select>
                  {createAuditErrors.status && (<small style={{ color: '#b3202c' }}>{createAuditErrors.status}</small>)}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Resource</label>
                  <input className="form-control" value={createAuditForm.resource} onChange={(e)=> setCreateAuditForm((f)=> ({ ...f, resource: e.target.value }))} />
                </div>
              </div>
              {/* IP Address field removed per request */}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setCreateAuditOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={createAuditSaving}><i className="fas fa-save"></i> {createAuditSaving ? 'Saving...' : 'Create Log'}</button>
            </div>
          </form>
        </div>
      </div>

          {/* Compliance Overview */}
          <div className="compliance-overview">
            <div className="section-header">
              <div className="section-title">Compliance Overview</div>
              <button className="btn btn-primary" onClick={refreshCompliance} disabled={refreshing}>
                {refreshing ? (<><i className="fas fa-spinner fa-spin"></i> Refreshing...</>) : (<><i className="fas fa-sync"></i> Refresh Status</>)}
              </button>
            </div>

            <div className="compliance-stats">
              <div className="stat-card">
                <div className="stat-icon"><i className="fas fa-check-circle"></i></div>
                <div className="stat-value">{stats.total ? Math.round((stats.compliant / stats.total) * 100) : 0}%</div>
                <div className="stat-label">Overall Compliance</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><i className="fas fa-file-contract"></i></div>
                <div className="stat-value">{stats.total}</div>
                <div className="stat-label">Active Policies</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><i className="fas fa-exclamation-triangle"></i></div>
                <div className="stat-value">{stats.nonCompliant}</div>
                <div className="stat-label">Compliance Gaps</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><i className="fas fa-history"></i></div>
                <div className="stat-value">2,487</div>
                <div className="stat-label">Audit Entries (7 days)</div>
              </div>
            </div>

            <div className="compliance-progress">
              <div className="progress-header">
                <div className="progress-title">GDPR Compliance Progress</div>
                <div className="progress-percent">{progress}%</div>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }}></div></div>
              <div className="progress-labels"><span>0%</span><span>50%</span><span>100%</span></div>
            </div>
          </div>

          {/* Audit Logs */}
          <div className="audit-logs">
            <div className="logs-header">
              <div className="section-title">Audit Trail</div>
              <div className="search-box">
                <input className="search-input" placeholder="Search audit logs..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                <button className="btn btn-primary" onClick={() => loadAuditLogs({ page: 1, q: searchTerm })}>
                  <i className="fas fa-search"></i> Search
                </button>
                <button className="btn btn-success" onClick={() => setModalOpen(true)}><i className="fas fa-file-export"></i> Export Logs</button>
                <button className="btn" onClick={openCreateAudit}><i className="fas fa-plus"></i> New Log</button>
              </div>
            </div>

            <table className="logs-table">
              <thead>
                <tr><th>Timestamp</th><th>User</th><th>Action</th><th>Resource</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {auditLoading && (
                  <tr><td colSpan={6} style={{ textAlign: 'center' }}>Loading logs...</td></tr>
                )}
                {auditError && !auditLoading && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: '#b3202c' }}>{auditError}</td></tr>
                )}
                {!auditLoading && !auditError && auditLogs.map((row) => (
                  <tr key={row._id}>
                    <td>{row.createdAt ? String(row.createdAt).replace('T',' ').slice(0,19) : ''}</td>
                    <td>{row.userName || '—'}</td>
                    <td><span className={`audit-action action-${row.action}`}>{row.action}</span></td>
                    <td>{[row.resourceType, row.resourceId || '', row.resourceLabel || ''].filter(Boolean).join(' ')}</td>
                    <td>{row.status || '—'}</td>
                    <td>
                      <button className="btn btn-sm" title="Edit" onClick={() => openEditAudit(row)}>
                        <i className="fas fa-edit"></i>
                      </button>
                      <button className="btn btn-danger btn-sm" title="Delete" onClick={() => deleteAuditLog(row._id)}>
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                ))}
                {!auditLoading && !auditError && auditLogs.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center' }}>No audit logs found</td></tr>
                )}
              </tbody>
            </table>

            <div className="pagination">
              <div className="pagination-info">
                {auditTotal > 0 ? `Showing ${(auditPage-1)*auditLimit+1}-${Math.min(auditPage*auditLimit, auditTotal)} of ${auditTotal} audit entries` : 'No entries'}
              </div>
              <div className="pagination-controls">
                {Array.from({ length: Math.max(1, Math.ceil(auditTotal / auditLimit)) }, (_, i) => i + 1).slice(0, 10).map((p) => (
                  <button
                    key={p}
                    className={`page-btn ${auditPage===p?'active':''}`}
                    onClick={() => { setAuditPage(p); loadAuditLogs({ page: p, q: searchTerm }); }}
                  >{p}</button>
                ))}
                {auditPage < Math.ceil(auditTotal / auditLimit) && (
                  <button className="page-btn" onClick={() => { const np = auditPage + 1; setAuditPage(np); loadAuditLogs({ page: np, q: searchTerm }); }}>Next</button>
                )}
              </div>
            </div>
          </div>

          

          {/* Compliance Framework */}
          <div className="compliance-framework">
            <div className="section-header">
              <div className="section-title">Compliance Framework</div>
              <div className="framework-actions" style={{ display:'flex', gap:10 }}>
                <button className="btn btn-primary" onClick={() => alert('Opening compliance framework management...')}><i className="fas fa-cog"></i> Manage Frameworks</button>
                <button className="btn btn-success" onClick={openCreate}><i className="fas fa-plus"></i> New {activeFramework.toUpperCase()} Item</button>
              </div>
            </div>

            <div className="framework-tabs">
              {['gdpr','imo','hipaa','custom'].map(tab => (
                <div key={tab} className={`framework-tab ${activeFramework===tab?'active':''}`} onClick={() => setActiveFramework(tab)} data-tab={tab}>
                  {tab.toUpperCase() === 'GDPR' ? 'GDPR' : tab.toUpperCase()}
                </div>
              ))}
            </div>

            <div className="framework-content active" id="framework-content">
              <div className="framework-grid">
                {items.filter(it => it.framework === activeFramework).map(it => (
                  <div key={it._id} className="framework-card">
                    <div className="framework-header">
                      <div className="framework-name">{it.title}</div>
                      <div className={`compliance-status ${it.status==='compliant'?'status-compliant': it.status==='partial'?'status-partial':'status-noncompliant'}`}>
                        {it.status === 'non_compliant' ? 'Non-compliant' : (it.status === 'partial' ? 'Partial' : 'Compliant')}
                      </div>
                    </div>
                    <div className="framework-details">
                      <div className="detail-item"><span className="detail-label">Last Audit:</span><span className="detail-value">{it.lastAuditAt ? String(it.lastAuditAt).slice(0,10) : '—'}</span></div>
                      <div className="detail-item"><span className="detail-label">Requirements:</span><span className="detail-value">{it.requirementsMet}/{it.requirementsTotal} Met</span></div>
                      {it.owner && (<div className="detail-item"><span className="detail-label">Data Officer:</span><span className="detail-value">{it.owner}</span></div>)}
                    </div>
                    <div className="framework-actions">
                      <button className="btn btn-primary btn-sm" onClick={() => openEdit(it)}><i className="fas fa-edit"></i> Edit</button>
                      <button className="btn btn-info btn-sm" onClick={() => alert(`Generating report for: ${it.title}`)}><i className="fas fa-file-pdf"></i> Report</button>
                      {it.status !== 'compliant' && (
                        <button className="btn btn-warning btn-sm" onClick={() => alert(`Opening issue resolution for: ${it.title}`)}><i className="fas fa-exclamation-triangle"></i> Fix Issues</button>
                      )}
                      <button className="btn btn-danger btn-sm" onClick={() => onDelete(it._id)}><i className="fas fa-trash"></i> Delete</button>
                    </div>
                  </div>
                ))}
                {items.filter(it => it.framework === activeFramework).length === 0 && (
                  <div className="framework-card" style={{ gridColumn: '1 / -1', background:'#fff' }}>
                    <div className="framework-header"><div className="framework-name">No items</div></div>
                    <div className="framework-actions">
                      <button className="btn btn-success btn-sm" onClick={openCreate}><i className="fas fa-plus"></i> Create Item</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Regulatory Reports section removed per request */}

          {/* Compliance Items (CRUD) */}
          <div className="compliance-items">
            <div className="section-header">
              <div className="section-title">Compliance Items</div>
              <div>
                <input className="form-control" placeholder="Search..." style={{ width: 220, display: 'inline-block', marginRight: 8 }} value={filters.q} onChange={(e)=> setFilters((f)=>({ ...f, q: e.target.value }))} />
                <select className="form-control" value={filters.framework} onChange={(e)=> setFilters((f)=>({ ...f, framework: e.target.value }))} style={{ width: 140, display: 'inline-block', marginRight: 8 }}>
                  <option value="all">All</option>
                  <option value="gdpr">GDPR</option>
                  <option value="imo">IMO</option>
                  <option value="hipaa">HIPAA</option>
                  <option value="custom">Custom</option>
                </select>
                <select className="form-control" value={filters.status} onChange={(e)=> setFilters((f)=>({ ...f, status: e.target.value }))} style={{ width: 160, display: 'inline-block', marginRight: 8 }}>
                  <option value="all">All status</option>
                  <option value="compliant">Compliant</option>
                  <option value="partial">Partial</option>
                  <option value="non_compliant">Non-compliant</option>
                </select>
                <button className="btn btn-primary" onClick={() => loadItems()} style={{ marginRight: 8 }}><i className="fas fa-filter"></i> Apply</button>
                <button className="btn" onClick={() => { setFilters({ framework: 'all', status: 'all', q: '' }); loadItems(); }} style={{ marginRight: 8 }}><i className="fas fa-redo"></i> Reset</button>
                <button className="btn btn-success" onClick={openCreate}><i className="fas fa-plus"></i> New Item</button>
              </div>
            </div>

            {error && <div className="alert" style={{ marginBottom: 12 }}>{error}</div>}

            <div className="table-responsive">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Framework</th>
                    <th>Status</th>
                    <th>Owner</th>
                    <th>Reqs</th>
                    <th>Last Audit</th>
                    <th>Due</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it._id}>
                      <td>{it.title}</td>
                      <td>{it.framework?.toUpperCase?.() || it.framework}</td>
                      <td>{it.status}</td>
                      <td>{it.owner}</td>
                      <td>{it.requirementsMet}/{it.requirementsTotal}</td>
                      <td>{it.lastAuditAt ? String(it.lastAuditAt).slice(0,10) : ''}</td>
                      <td>{it.dueDate ? String(it.dueDate).slice(0,10) : ''}</td>
                      <td>
                        <button className="btn btn-sm" onClick={() => openEdit(it)}><i className="fas fa-edit"></i></button>
                        <button className="btn btn-danger btn-sm" onClick={() => onDelete(it._id)}><i className="fas fa-trash"></i></button>
                      </td>
                    </tr>
                  ))}
                  {!items.length && (
                    <tr><td colSpan={8} style={{ textAlign: 'center' }}>{loading ? 'Loading...' : 'No items found'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* Export Configuration Modal */}
      <div className={`modal ${modalOpen ? 'open' : ''}`} onClick={(e) => { if (e.target.classList.contains('modal')) setModalOpen(false); }}>
        <div className="modal-content">
          <div className="modal-header">
            <div className="modal-title">Export Audit Data</div>
            <button className="close-modal" onClick={() => setModalOpen(false)}>&times;</button>
          </div>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Export Time Range</label>
              <div className="form-row">
                <div className="form-group"><input type="date" className="form-control" value={exportFrom} onChange={(e)=> setExportFrom(e.target.value)} /></div>
                <div className="form-group"><input type="date" className="form-control" value={exportTo} onChange={(e)=> setExportTo(e.target.value)} /></div>
            </div>
            <div className="form-group">
              <label className="form-label">Data Anonymization</label>
              <div className="checkbox-group">
                <label className="checkbox-item"><input type="checkbox" defaultChecked /> Anonymize Personal Data</label>
                <label className="checkbox-item"><input type="checkbox" /> Anonymize Medical Data</label>
                <label className="checkbox-item"><input type="checkbox" defaultChecked /> Anonymize IP Addresses</label>
                <label className="checkbox-item"><input type="checkbox" /> Include System Metadata</label>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Export Format</label>
              <select className="form-control" defaultValue="PDF Report">
                <option>PDF Report</option>
                <option>Excel Spreadsheet</option>
                <option>CSV Data</option>
                <option>JSON Format</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Regulatory Framework</label>
              <select className="form-control" defaultValue="GDPR Compliance">
                <option>GDPR Compliance</option>
                <option>IMO Requirements</option>
                <option>HIPAA Standards</option>
                <option>Custom Framework</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Additional Notes</label>
              <textarea className="form-control" rows={3} placeholder="Add any notes about this export..."></textarea>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={generateAuditExport} disabled={exportLoading}>{exportLoading ? (<><i className="fas fa-spinner fa-spin"></i> Generating...</>) : (<>Generate Export</>)}</button>
          </div>
        </div>
      </div>

      {/* Regulatory Report modals removed per request */}
      </div>

      {/* Compliance Item Editor Modal */}
      {editorOpen && (
        <div className="modal open" onClick={(e) => { if (e.target.classList.contains('modal')) setEditorOpen(false); }}>
          <div className="modal-content">
            <div className="modal-header">
              <div className="modal-title">{editingId ? 'Edit Compliance Item' : 'New Compliance Item'}</div>
              <button className="close-modal" onClick={() => setEditorOpen(false)}>&times;</button>
            </div>
            <form onSubmit={submitForm}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input className="form-control" value={form.title} onChange={(e)=> setForm((f)=>({ ...f, title: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Framework</label>
                    <select className="form-control" value={form.framework} onChange={(e)=> setForm((f)=>({ ...f, framework: e.target.value }))}>
                      <option value="gdpr">GDPR</option>
                      <option value="imo">IMO</option>
                      <option value="hipaa">HIPAA</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" value={form.status} onChange={(e)=> setForm((f)=>({ ...f, status: e.target.value }))}>
                      <option value="compliant">compliant</option>
                      <option value="partial">partial</option>
                      <option value="non_compliant">non_compliant</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Owner</label>
                    <input className="form-control" value={form.owner} onChange={(e)=> setForm((f)=>({ ...f, owner: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Requirements Met</label>
                    <input type="number" className="form-control" value={form.requirementsMet} onChange={(e)=> setForm((f)=>({ ...f, requirementsMet: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Requirements Total</label>
                    <input type="number" className="form-control" value={form.requirementsTotal} onChange={(e)=> setForm((f)=>({ ...f, requirementsTotal: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Last Audit</label>
                    <input type="date" className="form-control" value={form.lastAuditAt} onChange={(e)=> setForm((f)=>({ ...f, lastAuditAt: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input type="date" className="form-control" value={form.dueDate} onChange={(e)=> setForm((f)=>({ ...f, dueDate: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Tags (comma separated)</label>
                    <input className="form-control" value={form.tags} onChange={(e)=> setForm((f)=>({ ...f, tags: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-control" value={form.notes} onChange={(e)=> setForm((f)=>({ ...f, notes: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setEditorOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}><i className="fas fa-save"></i> {editingId ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
