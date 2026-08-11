import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Navigate } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { useAuth } from '../contexts/AuthContext';
import { CalendarDays, DollarSign, Mail, ClipboardList, RefreshCw, ShieldCheck, UserPlus, UtensilsCrossed, Plus, Trash2, Music2, Link2, Unlink, CheckCircle2, AlertCircle } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, tone = 'slate' }) => (
  <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 flex items-start gap-3 sm:gap-4 shadow-sm" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, '-')}`}>
    <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl grid place-items-center bg-${tone}-100 text-${tone}-600 flex-shrink-0`}>
      <Icon size={18} />
    </div>
    <div className="min-w-0">
      <p className="text-[10px] sm:text-xs uppercase tracking-wider text-slate-500 truncate">{label}</p>
      <p className="text-lg sm:text-2xl font-semibold text-slate-900 mt-0.5 sm:mt-1 truncate">{value}</p>
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const map = {
    paid:      'bg-emerald-100 text-emerald-700',
    pending:   'bg-amber-100 text-amber-700',
    confirmed: 'bg-blue-100 text-blue-700',
    cancelled: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${map[status] || 'bg-slate-100 text-slate-700'}`}>
      {status || 'unknown'}
    </span>
  );
};

const AdminPage = () => {
  const { user, loading: authLoading } = useAuth();
  const API_URL = process.env.REACT_APP_BACKEND_URL;
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuItems, setMenuItems] = useState([]);
  const [menuForm, setMenuForm] = useState({ tab: 'restaurant', section: '', name: '', price: '' });
  const [tiktokStatus, setTiktokStatus] = useState(null);
  const [tiktokBusy, setTiktokBusy] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [b, m, s, u, mi, tk] = await Promise.all([
        axios.get(`${API_URL}/api/admin/bookings`, { withCredentials: true }),
        axios.get(`${API_URL}/api/admin/contact-messages`, { withCredentials: true }),
        axios.get(`${API_URL}/api/admin/stats`, { withCredentials: true }),
        axios.get(`${API_URL}/api/admin/users`, { withCredentials: true }),
        axios.get(`${API_URL}/api/menu-items`),
        axios.get(`${API_URL}/api/tiktok/status`, { withCredentials: true }).catch(() => ({ data: null })),
      ]);
      setBookings(b.data);
      setMessages(m.data);
      setStats(s.data);
      setUsers(u.data);
      setTiktokStatus(tk.data);
      // Flatten grouped menu response into a single list for the admin table
      const flat = [];
      Object.entries(mi.data || {}).forEach(([tabKey, blk]) => {
        (blk.sections || []).forEach((sec) => {
          (sec.items || []).forEach((item) => {
            flat.push({ ...item, tab: item.tab || tabKey });
          });
        });
      });
      setMenuItems(flat);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    if (user?.role === 'admin') fetchAll();
  }, [user, fetchAll]);

  // Handle TikTok OAuth callback redirect (?tiktok=connected|error)
  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    const params = new URLSearchParams(window.location.search);
    const tk = params.get('tiktok');
    if (tk === 'connected') {
      toast.success('TikTok connected — pulling your latest videos');
      setTab('tiktok');
      window.history.replaceState({}, '', '/admin');
      fetchAll();
    } else if (tk === 'error') {
      const reason = params.get('reason') || 'unknown';
      toast.error(`TikTok connection failed: ${reason}`);
      setTab('tiktok');
      window.history.replaceState({}, '', '/admin');
    }
  }, [user, fetchAll]);

  const connectTikTok = () => {
    // Full-page navigate so cookies flow to the OAuth start endpoint,
    // which redirects to TikTok, which redirects back to /api/tiktok/oauth/callback.
    window.location.href = `${API_URL}/api/tiktok/oauth/start`;
  };

  const syncTikTok = async () => {
    setTiktokBusy(true);
    try {
      const r = await axios.post(`${API_URL}/api/tiktok/sync`, {}, { withCredentials: true });
      toast.success(`Synced ${r.data.count} video${r.data.count === 1 ? '' : 's'} from TikTok`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'TikTok sync failed');
    } finally {
      setTiktokBusy(false);
    }
  };

  const disconnectTikTok = async () => {
    if (!window.confirm('Disconnect TikTok? Cached videos will be cleared and the public page will show the empty state until you reconnect.')) return;
    setTiktokBusy(true);
    try {
      await axios.post(`${API_URL}/api/tiktok/disconnect`, {}, { withCredentials: true });
      toast.success('TikTok disconnected');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to disconnect');
    } finally {
      setTiktokBusy(false);
    }
  };

  const updateStatus = async (bookingId, field, value) => {
    try {
      await axios.patch(`${API_URL}/api/admin/bookings/${bookingId}`, { [field]: value }, { withCredentials: true });
      toast.success('Booking updated');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed');
    }
  };

  const createMenuItem = async (e) => {
    e.preventDefault();
    const price = parseFloat(menuForm.price);
    if (!menuForm.section.trim() || !menuForm.name.trim() || Number.isNaN(price) || price < 0) {
      toast.error('Fill in section, name and a valid price');
      return;
    }
    try {
      await axios.post(`${API_URL}/api/admin/menu-items`, {
        tab: menuForm.tab,
        section: menuForm.section.trim(),
        name: menuForm.name.trim(),
        price,
      }, { withCredentials: true });
      toast.success('Menu item added');
      setMenuForm({ tab: menuForm.tab, section: '', name: '', price: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add item');
    }
  };

  const patchMenuItem = async (itemId, field, value) => {
    const payload = { [field]: field === 'price' ? Number(value) : value };
    try {
      await axios.patch(`${API_URL}/api/admin/menu-items/${itemId}`, payload, { withCredentials: true });
      toast.success('Menu item updated');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed');
    }
  };

  const deleteMenuItem = async (itemId) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await axios.delete(`${API_URL}/api/admin/menu-items/${itemId}`, { withCredentials: true });
      toast.success('Menu item deleted');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Delete failed');
    }
  };

  if (authLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="admin-page">
      <Navigation />
      <div className="pt-24 sm:pt-28 pb-16 sm:pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6 sm:mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] font-semibold text-amber-600">Admin</p>
              <h1 className="text-2xl sm:text-4xl font-light tracking-tight text-slate-900 mt-1">Resort Dashboard</h1>
            </div>
            <button
              onClick={fetchAll}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-700 hover:bg-slate-50 self-start"
              data-testid="admin-refresh"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8 sm:mb-10">
              <StatCard icon={ClipboardList} label="Total Bookings" value={stats.total_bookings} tone="blue" />
              <StatCard icon={CalendarDays} label="Paid" value={stats.paid_bookings} tone="emerald" />
              <StatCard icon={DollarSign} label="Revenue" value={`₱${stats.total_revenue_php.toLocaleString()}`} tone="amber" />
              <StatCard icon={Mail} label="Messages" value={stats.total_contact_messages} tone="slate" />
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-2 mb-4 border-b border-slate-200 overflow-x-auto">
            {[
              { id: 'bookings', label: `Bookings (${bookings.length})` },
              { id: 'messages', label: `Contact Messages (${messages.length})` },
              { id: 'menu', label: `Menu (${menuItems.length})` },
              { id: 'users', label: `Users (${users.length})` },
              { id: 'tiktok', label: 'TikTok' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  tab === t.id ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
                data-testid={`admin-tab-${t.id}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">Loading…</div>
          ) : tab === 'bookings' ? (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3 text-left">Ref</th>
                      <th className="px-4 py-3 text-left">Guest</th>
                      <th className="px-4 py-3 text-left">Room</th>
                      <th className="px-4 py-3 text-left">Dates</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-left">Payment</th>
                      <th className="px-4 py-3 text-left">Booking</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.length === 0 ? (
                      <tr><td colSpan="8" className="p-8 text-center text-slate-500">No bookings yet.</td></tr>
                    ) : bookings.map((b) => (
                      <tr key={b.booking_id} className="border-t border-slate-100" data-testid={`admin-booking-row-${b.booking_id}`}>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">{b.reference_code}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{b.guest_name}</div>
                          <div className="text-xs text-slate-500">{b.guest_email}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{b.room_name}</td>
                        <td className="px-4 py-3 text-slate-700 text-xs">
                          <div>{b.check_in}</div>
                          <div className="text-slate-400">→ {b.check_out}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900">₱{Number(b.total_amount).toLocaleString()}</td>
                        <td className="px-4 py-3"><StatusBadge status={b.payment_status} /></td>
                        <td className="px-4 py-3"><StatusBadge status={b.booking_status} /></td>
                        <td className="px-4 py-3 text-right">
                          {b.booking_status !== 'cancelled' && (
                            <button
                              onClick={() => updateStatus(b.booking_id, 'booking_status', 'cancelled')}
                              className="text-xs text-red-600 hover:underline"
                              data-testid={`admin-cancel-${b.booking_id}`}
                            >
                              Cancel
                            </button>
                          )}
                          {b.booking_status === 'pending' && (
                            <button
                              onClick={() => updateStatus(b.booking_id, 'booking_status', 'confirmed')}
                              className="text-xs text-emerald-600 hover:underline ml-3"
                              data-testid={`admin-confirm-${b.booking_id}`}
                            >
                              Confirm
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'messages' ? (
            <div className="grid gap-3">
              {messages.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">No messages yet.</div>
              ) : messages.map((m, i) => (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5" data-testid={`admin-message-${i}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div>
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.email} · {m.phone}</p>
                    </div>
                    <p className="text-xs text-slate-400">{new Date(m.created_at).toLocaleString()}</p>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line">{m.message}</p>
                </div>
              ))}
            </div>
          ) : tab === 'menu' ? (
            <div className="space-y-4" data-testid="admin-menu-panel">
              {/* Add-item form */}
              <form
                onSubmit={createMenuItem}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
                data-testid="admin-menu-form"
              >
                <div className="sm:col-span-5 flex items-center gap-2 text-sm text-slate-600">
                  <UtensilsCrossed size={16} className="text-amber-600" />
                  <span>Add or edit any item on the public restaurant / bar menu. Changes go live instantly on the landing page.</span>
                </div>
                <select
                  value={menuForm.tab}
                  onChange={(e) => setMenuForm({ ...menuForm, tab: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  data-testid="admin-menu-form-tab"
                >
                  <option value="restaurant">Restaurant</option>
                  <option value="meals">All Meals</option>
                  <option value="bar">Bar</option>
                </select>
                <input
                  value={menuForm.section}
                  onChange={(e) => setMenuForm({ ...menuForm, section: e.target.value })}
                  placeholder="Section (e.g. Pasta)"
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm sm:col-span-1"
                  data-testid="admin-menu-form-section"
                />
                <input
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                  placeholder="Item name"
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm sm:col-span-1"
                  data-testid="admin-menu-form-name"
                />
                <input
                  value={menuForm.price}
                  onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                  placeholder="Price (₱)"
                  type="number"
                  min="0"
                  step="1"
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm sm:col-span-1"
                  data-testid="admin-menu-form-price"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-white text-sm font-medium hover:bg-amber-600 sm:col-span-1"
                  data-testid="admin-menu-form-submit"
                >
                  <Plus size={14} /> Add item
                </button>
              </form>

              {/* Item table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 text-left">Tab</th>
                        <th className="px-4 py-3 text-left">Section</th>
                        <th className="px-4 py-3 text-left">Name</th>
                        <th className="px-4 py-3 text-right">Price (₱)</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {menuItems.length === 0 ? (
                        <tr><td colSpan="5" className="p-8 text-center text-slate-500">No menu items yet.</td></tr>
                      ) : menuItems.map((it) => (
                        <tr key={it.item_id} className="border-t border-slate-100" data-testid={`admin-menu-row-${it.item_id}`}>
                          <td className="px-4 py-3">
                            <select
                              defaultValue={it.tab}
                              onBlur={(e) => e.target.value !== it.tab && patchMenuItem(it.item_id, 'tab', e.target.value)}
                              className="px-2 py-1 rounded border border-slate-200 bg-white text-xs"
                            >
                              <option value="restaurant">Restaurant</option>
                              <option value="meals">All Meals</option>
                              <option value="bar">Bar</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              defaultValue={it.section}
                              onBlur={(e) => e.target.value !== it.section && patchMenuItem(it.item_id, 'section', e.target.value)}
                              className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 text-xs"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              defaultValue={it.name}
                              onBlur={(e) => e.target.value !== it.name && patchMenuItem(it.item_id, 'name', e.target.value)}
                              className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 text-sm text-slate-800"
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <input
                              type="number"
                              min="0"
                              defaultValue={it.price}
                              onBlur={(e) => Number(e.target.value) !== Number(it.price) && patchMenuItem(it.item_id, 'price', e.target.value)}
                              className="w-24 px-2 py-1 rounded border border-transparent hover:border-slate-200 text-sm text-right tabular-nums"
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => deleteMenuItem(it.item_id)}
                              className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                              data-testid={`admin-menu-delete-${it.item_id}`}
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {/* Users tab */}
          {tab === 'users' && !loading && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center gap-2 text-sm text-slate-600">
                <UserPlus size={16} className="text-amber-600" />
                <span>Promote any registered user to admin. The head admin (jubertborra1@gmail.com) is protected.</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3 text-left">Name / Email</th>
                      <th className="px-4 py-3 text-left">Role</th>
                      <th className="px-4 py-3 text-left">Joined</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr><td colSpan="4" className="p-8 text-center text-slate-500">No users yet.</td></tr>
                    ) : users.map((u) => {
                      const isLeader = u.email === 'jubertborra1@gmail.com';
                      const changeRole = async (newRole) => {
                        try {
                          await axios.patch(`${API_URL}/api/admin/users/${u.user_id}/role`, { role: newRole }, { withCredentials: true });
                          toast.success(`Updated ${u.email} to ${newRole}`);
                          fetchAll();
                        } catch (err) {
                          toast.error(err.response?.data?.detail || 'Failed to update role');
                        }
                      };
                      return (
                        <tr key={u.user_id} className="border-t border-slate-100" data-testid={`admin-user-row-${u.user_id}`}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {isLeader && <ShieldCheck size={14} className="text-amber-500 flex-shrink-0" title="Head admin" />}
                              <div>
                                <div className="font-medium text-slate-900">{u.name || '—'}</div>
                                <div className="text-xs text-slate-500">{u.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${u.role === 'admin' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'}`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {isLeader ? (
                              <span className="text-xs text-slate-400">Protected</span>
                            ) : u.role === 'admin' ? (
                              <button
                                onClick={() => changeRole('user')}
                                className="text-xs text-slate-600 hover:text-red-600 hover:underline"
                                data-testid={`demote-${u.user_id}`}
                              >
                                Remove admin
                              </button>
                            ) : (
                              <button
                                onClick={() => changeRole('admin')}
                                className="text-xs text-amber-600 hover:underline font-medium"
                                data-testid={`promote-${u.user_id}`}
                              >
                                Make admin
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TikTok tab */}
          {tab === 'tiktok' && !loading && (
            <div className="space-y-6" data-testid="admin-tiktok-panel">
              {/* Status card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-pink-500 via-red-500 to-cyan-400 p-0.5 flex-shrink-0">
                      <div className="h-full w-full rounded-[10px] bg-white flex items-center justify-center">
                        <Music2 className="h-6 w-6 text-slate-900" />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-slate-900">TikTok Integration</h3>
                        {tiktokStatus?.connected ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 size={12} /> Connected
                          </span>
                        ) : tiktokStatus?.configured ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                            <AlertCircle size={12} /> Not connected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            <AlertCircle size={12} /> Not configured
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mt-1">
                        Auto-sync the newest videos from{' '}
                        <a href="https://www.tiktok.com/@potipotgatewayresort" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-800 underline">
                          @potipotgatewayresort
                        </a>{' '}
                        to the public &ldquo;That Resort Guy&rdquo; page.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tiktokStatus?.connected ? (
                      <>
                        <button
                          onClick={syncTikTok}
                          disabled={tiktokBusy}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-700 disabled:opacity-50"
                          data-testid="admin-tiktok-sync-btn"
                        >
                          <RefreshCw size={14} className={tiktokBusy ? 'animate-spin' : ''} /> Sync now
                        </button>
                        <button
                          onClick={disconnectTikTok}
                          disabled={tiktokBusy}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
                          data-testid="admin-tiktok-disconnect-btn"
                        >
                          <Unlink size={14} /> Disconnect
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={connectTikTok}
                        disabled={!tiktokStatus?.configured || tiktokBusy}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-pink-500 via-red-500 to-cyan-500 text-white text-sm font-bold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                        data-testid="admin-tiktok-connect-btn"
                      >
                        <Link2 size={14} /> Connect TikTok
                      </button>
                    )}
                  </div>
                </div>

                {/* Details grid */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Handle</p>
                    <p className="text-sm text-slate-900 font-medium mt-1 truncate">
                      {tiktokStatus?.display_name || (tiktokStatus?.connected ? tiktokStatus?.open_id : '—')}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Cached Videos</p>
                    <p className="text-sm text-slate-900 font-semibold mt-1">{tiktokStatus?.video_count ?? 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Last Synced</p>
                    <p className="text-sm text-slate-900 mt-1">
                      {tiktokStatus?.last_synced_at ? new Date(tiktokStatus.last_synced_at).toLocaleString() : '—'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Auto-sync</p>
                    <p className="text-sm text-slate-900 mt-1">Every 6 hours</p>
                  </div>
                </div>

                {tiktokStatus?.last_sync_error && (
                  <div className="mt-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm p-3" data-testid="admin-tiktok-sync-error">
                    <span className="font-semibold">Last sync error: </span>{tiktokStatus.last_sync_error}
                  </div>
                )}
              </div>

              {/* Setup instructions (only when not configured) */}
              {!tiktokStatus?.configured && (
                <div className="bg-white rounded-2xl border border-amber-200 p-5 sm:p-6" data-testid="admin-tiktok-setup">
                  <h4 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <AlertCircle size={16} className="text-amber-500" /> Setup required
                  </h4>
                  <p className="text-sm text-slate-600 mb-3">
                    Add these to <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">backend/.env</code>:
                  </p>
                  <ol className="text-sm text-slate-700 space-y-2 list-decimal pl-5">
                    <li>Register a Web app at <a href="https://developers.tiktok.com/" target="_blank" rel="noopener noreferrer" className="text-amber-600 underline">developers.tiktok.com</a></li>
                    <li>Add products: <span className="font-semibold">Login Kit</span> + <span className="font-semibold">TikTok API (Display API)</span></li>
                    <li>Request scopes: <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">user.info.basic</code>, <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">video.list</code></li>
                    <li>Add redirect URI (exact match):<br/>
                      <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded break-all">{API_URL}/api/tiktok/oauth/callback</code>
                    </li>
                    <li>Paste the Client Key + Client Secret to your developer once approved</li>
                  </ol>
                </div>
              )}

              {/* Ready-to-connect note */}
              {tiktokStatus?.configured && !tiktokStatus?.connected && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 text-sm text-slate-600" data-testid="admin-tiktok-ready">
                  Click <span className="font-semibold text-slate-900">Connect TikTok</span> above. You&apos;ll be redirected to TikTok to authorize as{' '}
                  <span className="font-mono text-slate-800">@potipotgatewayresort</span>, then bounced back here. Do this once — after that, syncs run automatically every 6 hours.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default AdminPage;
