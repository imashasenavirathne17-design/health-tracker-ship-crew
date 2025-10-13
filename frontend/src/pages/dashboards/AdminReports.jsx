import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import { clearSession, getUser } from '../../lib/token';
import './adminReports.css';
import api from '../../lib/api';

export default function AdminReports() {
  const navigate = useNavigate();
  const user = getUser();

  // Auto logout on inactivity (consistent with other admin pages)
  useEffect(() => {
    let timer = setTimeout(() => { clearSession(); navigate('/login'); }, 30 * 60 * 1000);
    const reset = () => { clearTimeout(timer); timer = setTimeout(() => { clearSession(); navigate('/login'); }, 30 * 60 * 1000); };
    window.addEventListener('mousemove', reset);
    window.addEventListener('keydown', reset);
    return () => { clearTimeout(timer); window.removeEventListener('mousemove', reset); window.removeEventListener('keydown', reset); };
  }, [navigate]);

  const onLogout = () => { clearSession(); navigate('/login'); };

  // pagination active page (fake)
  const [activePage, setActivePage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ totalReports: 0, monthReports: 0, scheduledReports: 0, complianceRate: 0, categoryCounts: {} });
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ category: 'all', status: 'all', type: '', schedule: 'all' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    reportType: '',
    category: 'summary',
    status: 'completed',
    startDate: '',
    endDate: '',
    description: '',
    sections: '',
    tags: ''
  });

  const loadReports = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        q: query || undefined,
        category: filters.category !== 'all' ? filters.category : undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
        type: filters.type || undefined,
        schedule: filters.schedule === 'true' ? 'true' : undefined
      };
      const { data } = await api.get('/health/reports', { params });
      setReports(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
    } catch (e) {
      setError('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const { data } = await api.get('/health/reports/stats');
      setStats({
        totalReports: Number(data?.totalReports) || 0,
        monthReports: Number(data?.monthReports) || 0,
        scheduledReports: Number(data?.scheduledReports) || 0,
        complianceRate: Number(data?.complianceRate) || 0,
        categoryCounts: data?.categoryCounts || {}
      });
    } catch {
      /* noop */
    }
  };

  useEffect(() => {
    loadReports();
    loadStats();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ title: '', reportType: '', category: 'summary', status: 'completed', startDate: '', endDate: '', description: '', sections: '', tags: '' });
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingId(r?._id);
    setForm({
      title: r?.title || '',
      reportType: r?.reportType || '',
      category: r?.category || 'summary',
      status: r?.status || 'completed',
      startDate: r?.dateRange?.start ? String(r.dateRange.start).slice(0,10) : '',
      endDate: r?.dateRange?.end ? String(r.dateRange.end).slice(0,10) : '',
      description: r?.description || '',
      sections: Array.isArray(r?.sections) ? r.sections.join(', ') : '',
      tags: Array.isArray(r?.tags) ? r.tags.join(', ') : ''
    });
    setModalOpen(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      reportType: form.reportType,
      category: form.category,
      status: form.status,
      description: form.description,
      sections: form.sections,
      tags: form.tags,
      startDate: form.startDate,
      endDate: form.endDate
    };
    try {
      setLoading(true);
      setError('');
      if (editingId) {
        await api.put(`/health/reports/${editingId}`, payload);
      } else {
        await api.post('/health/reports', payload);
      }
      setModalOpen(false);
      await loadReports();
      await loadStats();
    } catch (err) {
      setError('Failed to save report');
    } finally {
      setLoading(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this report?')) return;
    try {
      setLoading(true);
      setError('');
      await api.delete(`/health/reports/${id}`);
      await loadReports();
      await loadStats();
    } catch {
      setError('Failed to delete report');
    } finally {
      setLoading(false);
    }
  };

  const exportPdf = async (id) => {
    try {
      const res = await api.get(`/health/reports/${id}/export/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'report.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to export PDF');
    }
  };

  const exportCsv = async (id) => {
    try {
      const res = await api.get(`/health/reports/${id}/export/csv`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to export CSV');
    }
  };

  return (
    <div className="admin-dashboard admin-reports">
      <div className="dashboard-container">
        <AdminSidebar onLogout={onLogout} />
        <main className="main-content">
          <div className="header">
            <h2>Reports & Analytics</h2>
            <div className="user-info">
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.fullName || 'Admin User')}&background=8338ec&color=fff`} alt="User" />
              <div>
                <div>{user?.fullName || 'Sarah Johnson'}</div>
                <small>Administrator</small>
              </div>
              <div className="status-badge status-active">Active</div>
            </div>
          </div>

          {/* Report Filters */}
          <div className="report-filters">
            <div className="section-header">
              <div className="section-title">Report Filters</div>
            </div>

            <div className="filter-row">
              <div className="filter-group">
                <label className="form-label">Date Range</label>
                <select className="form-control" defaultValue="Last 30 days">
                  <option>Last 7 days</option>
                  <option>Last 30 days</option>
                  <option>Last 90 days</option>
                  <option>Custom Range</option>
                </select>
              </div>

              <div className="filter-group">
                <label className="form-label">Report Type</label>
                <select className="form-control" value={filters.type} onChange={(e)=> setFilters((f)=>({ ...f, type: e.target.value }))}>
                  <option value="">All Reports</option>
                  <option value="User Activity">User Activity</option>
                  <option value="System Health">System Health</option>
                  <option value="Medical Data">Medical Data</option>
                  <option value="Inventory Status">Inventory Status</option>
                  <option value="Compliance">Compliance</option>
                </select>
              </div>

              <div className="filter-group">
                <label className="form-label">User Role</label>
                <select className="form-control" defaultValue="All Roles">
                  <option>All Roles</option>
                  <option>Administrator</option>
                  <option>Medical Officer</option>
                  <option>Inventory Manager</option>
                  <option>Crew Member</option>
                </select>
              </div>
            </div>

            <div className="filter-row">
              <div className="filter-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-control" value={form.startDate} onChange={(e)=> setForm((f)=>({ ...f, startDate: e.target.value }))} />
              </div>

              <div className="filter-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-control" value={form.endDate} onChange={(e)=> setForm((f)=>({ ...f, endDate: e.target.value }))} />
              </div>

              <div className="filter-group">
                <label className="form-label">Data Sensitivity</label>
                <select className="form-control" defaultValue="All Data">
                  <option>All Data</option>
                  <option>Anonymized Only</option>
                  <option>Sensitive Data</option>
                </select>
              </div>
            </div>

            <div className="filter-row">
              <button className="btn btn-primary" onClick={() => { loadReports(); }}>
                <i className="fas fa-filter"></i> Apply Filters
              </button>
              <button className="btn" onClick={() => { setQuery(''); setFilters({ category: 'all', status: 'all', type: '', schedule: 'all' }); loadReports(); }}>
                <i className="fas fa-redo"></i> Reset Filters
              </button>
              <button className="btn btn-success" onClick={openCreate}>
                <i className="fas fa-plus"></i> New Report
              </button>
            </div>
          </div>

          {/* Report Cards */}
          <div className="report-cards">
            <div className="report-card">
              <div className="report-icon"><i className="fas fa-users"></i></div>
              <div className="report-value">{stats.totalReports}</div>
              <div className="report-title">Active Users</div>
              <div className="report-desc">+12 from last month</div>
            </div>
            <div className="report-card">
              <div className="report-icon success"><i className="fas fa-heartbeat"></i></div>
              <div className="report-value">{stats.monthReports}</div>
              <div className="report-title">Health Records</div>
              <div className="report-desc">98.7% complete</div>
            </div>
            <div className="report-card">
              <div className="report-icon info"><i className="fas fa-boxes"></i></div>
              <div className="report-value">{stats.scheduledReports}</div>
              <div className="report-title">Inventory Items</div>
              <div className="report-desc">87% in stock</div>
            </div>
            <div className="report-card">
              <div className="report-icon warning"><i className="fas fa-exclamation-triangle"></i></div>
              <div className="report-value">{stats.complianceRate}%</div>
              <div className="report-title">Alerts Triggered</div>
              <div className="report-desc">This month</div>
            </div>
            <div className="report-card">
              <div className="report-icon danger"><i className="fas fa-bug"></i></div>
              <div className="report-value">0.12%</div>
              <div className="report-title">System Errors</div>
              <div className="report-desc">Below threshold</div>
            </div>
            <div className="report-card">
              <div className="report-icon"><i className="fas fa-shield-alt"></i></div>
              <div className="report-value">100%</div>
              <div className="report-title">Compliance</div>
              <div className="report-desc">GDPR & IMO standards</div>
            </div>
          </div>

          {/* Report Templates */}
          <div className="report-templates">
            <div className="section-header">
              <div className="section-title">Report Templates</div>
              <button className="btn btn-primary" onClick={openCreate}>
                <i className="fas fa-plus"></i> New Template
              </button>
            </div>
          </div>

          <div className="table-container">
            {error && <div className="error" style={{ marginBottom: 10, color: 'var(--danger)' }}>{error}</div>}
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r._id}>
                    <td>{r.title}</td>
                    <td>{r.reportType}</td>
                    <td>{r.category}</td>
                    <td>{r.status}</td>
                    <td>{r?.dateRange?.start ? String(r.dateRange.start).slice(0,10) : ''}</td>
                    <td>{r?.dateRange?.end ? String(r.dateRange.end).slice(0,10) : ''}</td>
                    <td>
                      <button className="btn btn-sm" onClick={() => openEdit(r)}><i className="fas fa-edit"></i> Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => onDelete(r._id)}><i className="fas fa-trash"></i></button>
                      <button className="btn btn-info btn-sm" onClick={() => exportPdf(r._id)}><i className="fas fa-file-pdf"></i></button>
                      <button className="btn btn-primary btn-sm" onClick={() => exportCsv(r._id)}><i className="fas fa-file-csv"></i></button>
                    </td>
                  </tr>
                ))}
                {!reports.length && (
                  <tr><td colSpan={7} style={{ textAlign: 'center' }}>{loading ? 'Loading...' : 'No reports found'}</td></tr>
                )}
              </tbody>
            </table>
          </div>

          

          

          
        </main>
      </div>
      {modalOpen && (
        <div className="modal open" onClick={(e) => { if (e.target.classList.contains('modal')) setModalOpen(false); }}>
          <div className="modal-content">
            <div className="modal-header">
              <div className="modal-title">{editingId ? 'Edit Report' : 'Create Report'}</div>
              <button className="close-modal" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={submitForm}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input className="form-control" value={form.title} onChange={(e)=> setForm((f)=>({ ...f, title: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Report Type</label>
                    <input className="form-control" value={form.reportType} onChange={(e)=> setForm((f)=>({ ...f, reportType: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-control" value={form.category} onChange={(e)=> setForm((f)=>({ ...f, category: e.target.value }))}>
                      <option value="summary">summary</option>
                      <option value="compliance">compliance</option>
                      <option value="inventory">inventory</option>
                      <option value="medical">medical</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" value={form.status} onChange={(e)=> setForm((f)=>({ ...f, status: e.target.value }))}>
                      <option value="completed">completed</option>
                      <option value="scheduled">scheduled</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input type="date" className="form-control" value={form.startDate} onChange={(e)=> setForm((f)=>({ ...f, startDate: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input type="date" className="form-control" value={form.endDate} onChange={(e)=> setForm((f)=>({ ...f, endDate: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" value={form.description} onChange={(e)=> setForm((f)=>({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Sections (comma separated)</label>
                    <input className="form-control" value={form.sections} onChange={(e)=> setForm((f)=>({ ...f, sections: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tags (comma separated)</label>
                    <input className="form-control" value={form.tags} onChange={(e)=> setForm((f)=>({ ...f, tags: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <i className="fas fa-save"></i> {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
