import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { ArrowLeftIcon as ArrowLeft, CaretDownIcon as CaretDown, MagnifyingGlassIcon as MagnifyingGlass, PlusIcon as Plus, EyeIcon as Eye, EyeSlashIcon as EyeSlash, PencilSimpleIcon as PencilSimple, TrashIcon as Trash, ToggleLeftIcon as ToggleLeft, ToggleRightIcon as ToggleRight, XIcon as X, WarningCircleIcon as WarningCircle, FunnelIcon as Funnel, RecycleIcon as Recycle, ArrowUUpLeftIcon as ArrowUUpLeft, ClockIcon as Clock, LockKeyIcon as LockKey } from '@phosphor-icons/react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

const ManageAccounts = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { showConfirm } = useConfirm();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(searchParams.get('role') || '');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRecycleBin, setShowRecycleBin] = useState(false);
  const [deletedUsers, setDeletedUsers] = useState([]);
  const [loadingDeleted, setLoadingDeleted] = useState(false);
  const [restoringId, setRestoringId] = useState(null);
  const [createForm, setCreateForm] = useState({
    firstName: '', lastName: '', email: '', password: '', role: 'REVIEWER'
  });

  const passwordRequirements = [
    { regex: /.{8,}/, text: 'At least 8 characters' },
    { regex: /[A-Z]/, text: 'Uppercase letter' },
    { regex: /[a-z]/, text: 'Lowercase letter' },
    { regex: /[0-9]/, text: 'Number' },
    { regex: /[^A-Za-z0-9]/, text: 'Special character' }
  ];

  const getPasswordValidation = (password) => {
    if (!password) return { isPasswordValid: false, colorClass: 'text-red-500' };
    const isPasswordValid = passwordRequirements.every(req => req.regex.test(password));
    const metRequirementsCount = passwordRequirements.filter(req => req.regex.test(password)).length;
    let colorClass = 'text-red-500';
    if (isPasswordValid) colorClass = 'text-green-600';
    else if (metRequirementsCount >= 3) colorClass = 'text-yellow-600';
    return { isPasswordValid, colorClass };
  };

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.append('role', roleFilter);
      if (search) params.append('search', search);
      const res = await client.get(`/superadmin/users?${params.toString()}`);
      setUsers(res.data);
    } catch (err) {
      console.error('Failed to fetch users', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    
    // Periodically fetch users to automatically clear expired pending icons
    const interval = setInterval(fetchUsers, 15000);
    return () => clearInterval(interval);
  }, [roleFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    fetchUsers();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!getPasswordValidation(createForm.password).isPasswordValid) {
      setError('Please ensure the password meets all requirements.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await client.post('/superadmin/users', createForm);
      setShowCreateModal(false);
      setCreateForm({ firstName: '', lastName: '', email: '', password: '', role: 'REVIEWER' });
      await fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create account');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (userId) => {
    setTogglingId(userId);
    try {
      const res = await client.put(`/superadmin/users/${userId}/toggle`);
      if (res.status === 202 && res.data.pendingApproval) {
        addToast(res.data.message, 'info');
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, pendingRequest: true, pendingActionType: u.isActive ? 'DEACTIVATE_ACCOUNT' : 'ACTIVATE_ACCOUNT' } : u));
      } else {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, isActive: res.data.isActive } : u));
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to toggle status', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (userId, email) => {
    const confirmed = await showConfirm(`Are you sure you want to move "${email}" to the recycle bin? They will be permanently deleted after 30 days.`);
    if (!confirmed) return;
    setDeletingId(userId);
    try {
      const res = await client.delete(`/superadmin/users/${userId}`);
      if (res.status === 202 && res.data.pendingApproval) {
        addToast(res.data.message, 'info');
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, pendingRequest: true, pendingActionType: 'SOFT_DELETE' } : u));
      } else {
        setUsers(prev => prev.filter(u => u.id !== userId));
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to move user to recycle bin', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const fetchDeletedUsers = async () => {
    setLoadingDeleted(true);
    try {
      const res = await client.get('/superadmin/users/deleted');
      setDeletedUsers(res.data);
    } catch (err) {
      console.error('Failed to fetch deleted users', err);
    } finally {
      setLoadingDeleted(false);
    }
  };

  const openRecycleBin = () => {
    setShowRecycleBin(true);
    fetchDeletedUsers();
  };

  const handleRestore = async (userId) => {
    setRestoringId(userId);
    try {
      await client.put(`/superadmin/users/${userId}/restore`);
      setDeletedUsers(prev => prev.filter(u => u.id !== userId));
      await fetchUsers(); // Refresh main list
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to restore user', 'error');
    } finally {
      setRestoringId(null);
    }
  };

  const handlePermanentDelete = async (userId, email) => {
    const confirmed = await showConfirm(`Are you sure you want to PERMANENTLY delete "${email}"? This action cannot be undone.`);
    if (!confirmed) return;
    setDeletingId(userId);
    try {
      await client.delete(`/superadmin/users/${userId}/permanent`);
      setDeletedUsers(prev => prev.filter(u => u.id !== userId));
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to permanently delete user', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (editingUser.newPassword && !getPasswordValidation(editingUser.newPassword).isPasswordValid) {
      setError('Please ensure the new password meets all requirements.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      const updateData = {};
      if (editingUser.newEmail) updateData.email = editingUser.newEmail;
      if (editingUser.newPassword) updateData.password = editingUser.newPassword;
      if (editingUser.newRole) updateData.role = editingUser.newRole;

      const res = await client.put(`/superadmin/users/${editingUser.id}`, updateData);
      if (res.status === 202 && res.data.pendingApproval) {
        addToast(res.data.message, 'info');
        setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, pendingRequest: true, pendingActionType: 'UPDATE' } : u));
      } else {
        await fetchUsers();
      }
      setShowEditModal(false);
      setEditingUser(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelRequest = async (userId, type = 'ACTION', source = 'ACTION') => {
    setCancelingId(`${userId}-${source}`);
    try {
      await client.delete(`/superadmin/users/${userId}/cancel-request?type=${type}`);
      addToast('Pending request canceled.', 'success');
      setUsers(prev => prev.map(u => {
        if (u.id === userId) {
          if (type === 'VIEW_PASSWORD') return { ...u, pendingViewPwd: false };
          return { ...u, pendingRequest: false, pendingActionType: null };
        }
        return u;
      }));
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to cancel request', 'error');
    } finally {
      setCancelingId(null);
    }
  };

  const openEditModal = (user) => {
    setEditingUser({
      ...user,
      newEmail: user.email,
      newPassword: '',
      newRole: user.role
    });
    setError('');
    setShowEditModal(true);
  };

  const togglePasswordVisibility = async (userId) => {
    const user = users.find(u => u.id === userId);
    
    // If it's an admin without an approved view request
    if (user && user.role === 'ADMIN' && user.plainPassword === null) {
      if (user.pendingViewPwd) {
        const confirmed = await showConfirm(`Do you want to cancel the pending password view request?`);
        if (confirmed) {
          await handleCancelRequest(userId, 'VIEW_PASSWORD', 'PASSWORD');
        }
        return;
      }

      const confirmed = await showConfirm(`Request permission to view this Admin's password?`);
      if (!confirmed) return;

      try {
        const res = await client.post(`/superadmin/users/${userId}/request-password-view`);
        if (res.status === 202) {
          addToast(res.data.message, 'info');
          setUsers(prev => prev.map(u => u.id === userId ? { ...u, pendingViewPwd: true } : u));
        }
      } catch (err) {
        addToast(err.response?.data?.message || 'Failed to request permission', 'error');
      }
      return;
    }

    setVisiblePasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'APPLICANT': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'REVIEWER': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'ADMIN': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'SUPER_ADMIN': return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  // if (loading) return <LoadingSpinner text="Loading accounts..." />;

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900">Manage Accounts</h1>
          <p className="text-gray-500 mt-1">Create, edit, and manage all system accounts</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={openRecycleBin}
            className="flex items-center gap-2 px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
          >
            <Recycle size={18} weight="bold" />
            Recycle Bin
          </button>
          <button
            onClick={() => { setError(''); setShowCreateModal(true); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white rounded-xl font-medium hover:bg-accent-hover shadow-sm transition-colors"
          >
            <Plus size={18} weight="bold" />
            Create Account
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-4 mb-6">
        <form onSubmit={handleSearch} className="relative flex-1">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 transition-shadow text-sm"
          />
        </form>
        <div className="relative min-w-[200px]">
          <Funnel className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setLoading(true); }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
          >
            <option value="">All Roles</option>
            <option value="APPLICANT">Applicants</option>
            <option value="REVIEWER">Reviewers</option>
            <option value="ADMIN">Administrators</option>
          </select>
        </div>
      </div>

      {/* Accounts Table */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <LoadingSpinner text="Loading accounts..." />
        </div>
      ) : (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-100">
                <th className="text-left px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider">Name</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider">Email</th>
                <th className="text-center px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider">Password</th>
                <th className="text-center px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider">Role</th>
                <th className="text-center px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                <th className="text-center px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider">Created</th>
                <th className="text-center px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.filter(u => u.role !== 'SUPER_ADMIN').map(user => (
                <tr key={user.id} className={`hover:bg-gray-50/50 transition-colors ${!user.isActive ? 'opacity-50' : ''}`}>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-gray-900">
                      {user.profile ? `${user.profile.firstName} ${user.profile.lastName}` : '—'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm text-gray-600 font-mono">
                      {visiblePasswords[user.id] ? (user.plainPassword || 'Encrypted (Unsaved)') : '••••••••'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-lg border ${getRoleBadge(user.role)}`}>
                      {user.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {(() => {
                      const isPendingToggle = user.pendingActionType === 'ACTIVATE_ACCOUNT' || user.pendingActionType === 'DEACTIVATE_ACCOUNT';
                      const isDisabled = togglingId === user.id || cancelingId === `${user.id}-STATUS` || (!isPendingToggle && user.pendingRequest);
                      return (
                        <button
                          onClick={() => isPendingToggle ? handleCancelRequest(user.id, 'ACTION', 'STATUS') : handleToggleActive(user.id)}
                          disabled={isDisabled}
                          className={`flex items-center justify-center mx-auto gap-1.5 cursor-pointer group ${(!isPendingToggle && user.pendingRequest) ? 'disabled:opacity-50' : ''}`}
                          title={isPendingToggle ? 'Cancel Pending Request' : (!isPendingToggle && user.pendingRequest) ? 'Pending Admin Approval...' : user.isActive ? 'Click to deactivate' : 'Click to activate'}
                        >
                          {togglingId === user.id || cancelingId === `${user.id}-STATUS` ? (
                            <div className="w-7 h-7 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                          ) : isPendingToggle ? (
                            <>
                               <div className="relative w-6 h-6 flex items-center justify-center">
                                 <Clock size={24} weight="duotone" className="text-amber-500 group-hover:opacity-0 transition-opacity absolute" />
                                 <X size={20} weight="bold" className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity absolute" />
                               </div>
                               <span className="text-xs font-medium text-amber-700 group-hover:text-red-700 font-bold bg-amber-50 group-hover:bg-red-50 px-2 py-0.5 rounded-full border border-amber-200 group-hover:border-red-200 w-[60px] text-center">
                                 <span className="block group-hover:hidden">Pending</span>
                                 <span className="hidden group-hover:block">Cancel</span>
                               </span>
                            </>
                          ) : (
                            <>
                              {user.isActive ? (
                                <ToggleRight size={28} weight="fill" className={`text-green-500 transition-colors ${(!isPendingToggle && user.pendingRequest) ? '' : 'group-hover:text-green-600'}`} />
                              ) : (
                                <ToggleLeft size={28} weight="fill" className={`text-gray-300 transition-colors ${(!isPendingToggle && user.pendingRequest) ? '' : 'group-hover:text-gray-400'}`} />
                              )}
                              <span className={`text-xs font-medium ${user.isActive ? 'text-green-600' : 'text-gray-400'}`}>
                                {user.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </>
                          )}
                        </button>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 text-sm text-center text-gray-500">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => togglePasswordVisibility(user.id)}
                        disabled={user.pendingRequest && !user.pendingViewPwd}
                        className={`group p-2 rounded-lg transition-colors disabled:opacity-50 ${user.role === 'ADMIN' && user.plainPassword === null && !user.pendingViewPwd ? 'text-amber-500 hover:bg-amber-50' : 'text-gray-400 hover:text-accent hover:bg-accent/5'}`}
                        title={user.pendingRequest && !user.pendingViewPwd ? "Cannot request while another action is pending" : (user.role === 'ADMIN' && user.plainPassword === null ? (user.pendingViewPwd ? "Cancel Pending Request" : "Request Password View") : (visiblePasswords[user.id] ? "Hide Password" : "Show Password"))}
                      >
                        {user.role === 'ADMIN' && user.plainPassword === null ? (
                          user.pendingViewPwd ? (
                            cancelingId === `${user.id}-PASSWORD` ? (
                              <div className="w-[18px] h-[18px] border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <div className="relative w-[18px] h-[18px] flex items-center justify-center">
                                 <Clock size={18} className="text-amber-500 group-hover:opacity-0 absolute transition-opacity" />
                                 <X size={16} weight="bold" className="text-red-500 opacity-0 group-hover:opacity-100 absolute transition-opacity" />
                              </div>
                            )
                          ) : <LockKey size={18} />
                        ) : (
                          visiblePasswords[user.id] ? <EyeSlash size={18} /> : <Eye size={18} />
                        )}
                      </button>
                      {user.pendingRequest && user.pendingActionType === 'UPDATE' ? (
                        <button
                          onClick={() => handleCancelRequest(user.id, 'ACTION', 'ACTION')}
                          disabled={cancelingId === `${user.id}-ACTION`}
                          className="group p-2 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 text-amber-500 hover:bg-red-50"
                          title="Cancel Edit Request"
                        >
                          {cancelingId === `${user.id}-ACTION` ? (
                            <div className="w-[18px] h-[18px] border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <div className="relative w-[18px] h-[18px] flex items-center justify-center">
                               <Clock size={18} className="text-amber-500 group-hover:opacity-0 absolute transition-opacity" />
                               <X size={16} weight="bold" className="text-red-500 opacity-0 group-hover:opacity-100 absolute transition-opacity" />
                            </div>
                          )}
                        </button>
                      ) : (
                        <button
                          onClick={() => openEditModal(user)}
                          disabled={user.pendingRequest}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Edit"
                        >
                          <PencilSimple size={18} />
                        </button>
                      )}
                      
                      {user.pendingRequest && user.pendingActionType === 'SOFT_DELETE' ? (
                        <button
                          onClick={() => handleCancelRequest(user.id, 'ACTION', 'ACTION')}
                          disabled={cancelingId === `${user.id}-ACTION`}
                          className="group p-2 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 text-amber-500 hover:bg-red-50"
                          title="Cancel Delete Request"
                        >
                          {cancelingId === `${user.id}-ACTION` ? (
                            <div className="w-[18px] h-[18px] border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <div className="relative w-[18px] h-[18px] flex items-center justify-center">
                               <Clock size={18} className="text-amber-500 group-hover:opacity-0 absolute transition-opacity" />
                               <X size={16} weight="bold" className="text-red-500 opacity-0 group-hover:opacity-100 absolute transition-opacity" />
                            </div>
                          )}
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDelete(user.id, user.email)}
                          disabled={user.pendingRequest || deletingId === user.id}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50"
                          title="Delete"
                        >
                          {deletingId === user.id ? <div className="w-[18px] h-[18px] border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div> : <Trash size={18} />}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.filter(u => u.role !== 'SUPER_ADMIN').length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-400">No accounts found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Create Account Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Create New Account</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start gap-2">
                <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </div>
            )}

            <form onSubmit={handleCreate} className={`space-y-4 transition-all ${isSubmitting ? 'opacity-80 pointer-events-none' : ''}`}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <input type="text" value={createForm.firstName} onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value.replace(/[^a-zA-Z\s.\-']/g, '') })} maxLength="100" pattern="^[a-zA-Z\s\.\-']+$" title="Only letters, spaces, dots, and dashes are allowed" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <input type="text" value={createForm.lastName} onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value.replace(/[^a-zA-Z\s.\-']/g, '') })} maxLength="100" pattern="^[a-zA-Z\s\.\-']+$" title="Only letters, spaces, dots, and dashes are allowed" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <div className="relative">
                  <select value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none appearance-none pr-10 bg-white">
                    <option value="APPLICANT">Applicant</option>
                    <option value="REVIEWER">Reviewer</option>
                    <option value="ADMIN">Administrator</option>
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><CaretDown weight="bold" /></div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} maxLength="100" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input type="text" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} minLength="8" maxLength="128" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" required />
                {createForm.password && (
                  <div className={`mt-2 text-xs font-medium transition-colors ${getPasswordValidation(createForm.password).colorClass}`}>
                    Password must be at least 8 characters, and include an uppercase letter, a lowercase letter, a number, and a special character.
                  </div>
                )}
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-accent text-white rounded-xl font-semibold hover:bg-accent-hover shadow-sm transition-colors mt-2 disabled:opacity-70 flex items-center justify-center gap-2">
                {isSubmitting ? <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Creating...</> : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Account Modal */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowEditModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Edit Account</h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start gap-2">
                <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </div>
            )}

            <form onSubmit={handleEditSave} className={`space-y-4 transition-all ${isSubmitting ? 'opacity-80 pointer-events-none' : ''}`}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={editingUser.newEmail} onChange={(e) => setEditingUser({ ...editingUser, newEmail: e.target.value })} maxLength="100" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <div className="relative">
                  <select value={editingUser.newRole} onChange={(e) => setEditingUser({ ...editingUser, newRole: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none appearance-none pr-10 bg-white">
                    <option value="APPLICANT">Applicant</option>
                    <option value="REVIEWER">Reviewer</option>
                    <option value="ADMIN">Administrator</option>
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><CaretDown weight="bold" /></div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Password <span className="text-gray-400 font-normal">(leave blank to keep current)</span></label>
                <input type="text" value={editingUser.newPassword} onChange={(e) => setEditingUser({ ...editingUser, newPassword: e.target.value })} minLength="8" maxLength="128" placeholder="Enter new password..." className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
                {editingUser.newPassword && (
                  <div className={`mt-2 text-xs font-medium transition-colors ${getPasswordValidation(editingUser.newPassword).colorClass}`}>
                    Password must be at least 8 characters, and include an uppercase letter, a lowercase letter, a number, and a special character.
                  </div>
                )}
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-accent text-white rounded-xl font-semibold hover:bg-accent-hover shadow-sm transition-colors mt-2 disabled:opacity-70 flex items-center justify-center gap-2">
                {isSubmitting ? <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Saving...</> : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Recycle Bin Modal */}
      {showRecycleBin && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowRecycleBin(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl p-6 flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-100 text-gray-600 rounded-xl flex items-center justify-center shrink-0">
                  <Recycle size={28} weight="duotone" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Recycle Bin</h3>
                  <p className="text-sm text-gray-500 mt-0.5">Accounts here will be permanently deleted 30 days after being moved.</p>
                </div>
              </div>
              <button onClick={() => setShowRecycleBin(false)} className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 w-10 h-10 rounded-xl flex items-center justify-center transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-[300px]">
              {loadingDeleted ? (
                <div className="h-full flex items-center justify-center">
                  <LoadingSpinner text="Loading recycle bin..." />
                </div>
              ) : deletedUsers.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-20 h-20 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mb-4">
                    <Recycle size={40} weight="fill" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-1">Recycle Bin is Empty</h4>
                  <p className="text-gray-500 text-sm max-w-xs">No deleted accounts found. Accounts moved here are kept for 30 days before permanent deletion.</p>
                </div>
              ) : (
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="text-left px-5 py-3 text-xs font-bold text-gray-600 uppercase tracking-wider">Account</th>
                        <th className="text-left px-5 py-3 text-xs font-bold text-gray-600 uppercase tracking-wider">Role</th>
                        <th className="text-left px-5 py-3 text-xs font-bold text-gray-600 uppercase tracking-wider">Deleted Date</th>
                        <th className="text-left px-5 py-3 text-xs font-bold text-gray-600 uppercase tracking-wider">Time Remaining</th>
                        <th className="text-right px-5 py-3 text-xs font-bold text-gray-600 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {deletedUsers.map(user => {
                        const deletedDate = new Date(user.deletedAt);
                        const purgeDate = new Date(deletedDate.getTime() + 30 * 24 * 60 * 60 * 1000);
                        const daysRemaining = Math.ceil((purgeDate - new Date()) / (1000 * 60 * 60 * 24));
                        
                        return (
                          <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-5 py-4">
                              <div className="font-medium text-gray-900">{user.profile ? `${user.profile.firstName} ${user.profile.lastName}` : '—'}</div>
                              <div className="text-sm text-gray-500">{user.email}</div>
                            </td>
                            <td className="px-5 py-4">
                              <span className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-lg border ${getRoleBadge(user.role)}`}>
                                {user.role.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-sm text-gray-600">
                              {deletedDate.toLocaleDateString()}
                            </td>
                            <td className="px-5 py-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full ${daysRemaining <= 3 ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                                <Clock size={14} />
                                {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} left
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleRestore(user.id)}
                                  disabled={restoringId === user.id || deletingId === user.id}
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                                >
                                  {restoringId === user.id ? <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div> : <ArrowUUpLeft size={16} />}
                                  Restore
                                </button>
                                <button
                                  onClick={() => handlePermanentDelete(user.id, user.email)}
                                  disabled={deletingId === user.id || restoringId === user.id}
                                  className="flex items-center justify-center p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                  title="Permanently Delete Now"
                                >
                                  {deletingId === user.id ? <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div> : <Trash size={18} />}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAccounts;
