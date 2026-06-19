import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftIcon as ArrowLeft, PlusIcon as Plus, PencilSimpleIcon as PencilSimple, TrashIcon as Trash, XIcon as X } from '@phosphor-icons/react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

const Announcements = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { showConfirm } = useConfirm();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ title: '', message: '', visibleTo: 'ALL', expiresAt: '' });
  const [submitting, setSubmitting] = useState(false);
  
  const [sortBy, setSortBy] = useState('newest');

  const fetchAnnouncements = async () => {
    try {
      const res = await client.get('/announcements');
      setAnnouncements(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleOpenCreate = () => {
    setEditId(null);
    setFormData({ title: '', message: '', visibleTo: 'ALL', expiresAt: '' });
    setShowModal(true);
  };

  const handleOpenEdit = (ann) => {
    setEditId(ann.id);
    setFormData({ 
      title: ann.title, 
      message: ann.message, 
      visibleTo: ann.visibleTo, 
      expiresAt: ann.expiresAt ? new Date(ann.expiresAt).toISOString().split('T')[0] : '' 
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm('Are you sure you want to delete this announcement?');
    if (!confirmed) return;
    try {
      await client.delete(`/announcements/${id}`);
      setAnnouncements(announcements.filter(a => a.id !== id));
    } catch (err) {
      console.error(err);
      addToast('Failed to delete announcement', 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editId) {
        await client.put(`/announcements/${editId}`, formData);
      } else {
        await client.post('/announcements', formData);
      }
      setShowModal(false);
      fetchAnnouncements();
    } catch (err) {
      console.error(err);
      addToast('Failed to save announcement', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
            title="Go Back"
          >
            <ArrowLeft size={28} weight="bold" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
            <p className="text-sm text-gray-500 mt-1">Manage system-wide announcements and notifications</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-accent/50 cursor-pointer shadow-sm"
          >
            <option value="newest">Sort by: Newest First</option>
            <option value="oldest">Sort by: Oldest First</option>
            <option value="expiring">Sort by: Expiring Soon</option>
          </select>
          
          <button 
            onClick={handleOpenCreate}
            className="flex items-center gap-2 bg-accent text-white px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors shadow-sm font-semibold"
          >
            <Plus size={20} weight="bold" />
            Create Announcement
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Title</th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Created</th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Expires At</th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Visible To</th>
                <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading...</td></tr>
              ) : announcements.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <div className="text-gray-400 mb-2"><Plus size={48} className="mx-auto" /></div>
                    <p className="text-gray-500 font-medium">No announcements found. Create one to get started.</p>
                  </td>
                </tr>
              ) : (
                [...announcements].sort((a, b) => {
                  if (sortBy === 'oldest') {
                    return new Date(a.createdAt) - new Date(b.createdAt);
                  } else if (sortBy === 'expiring') {
                    if (!a.expiresAt) return 1;
                    if (!b.expiresAt) return -1;
                    return new Date(a.expiresAt) - new Date(b.expiresAt);
                  }
                  // default newest
                  return new Date(b.createdAt) - new Date(a.createdAt);
                }).map((ann) => (
                  <tr key={ann.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-gray-900">{ann.title}</div>
                      <div className="text-sm text-gray-500 truncate max-w-xs mt-1" title={ann.message}>{ann.message}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(ann.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {ann.expiresAt ? new Date(ann.expiresAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold">{ann.visibleTo}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button onClick={() => handleOpenEdit(ann)} className="p-2 text-gray-400 hover:text-accent transition-colors"><PencilSimple size={20} weight="bold" /></button>
                      <button onClick={() => handleDelete(ann.id)} className="p-2 text-gray-400 hover:text-red-600 transition-colors ml-2"><Trash size={20} weight="bold" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-900">{editId ? 'Edit Announcement' : 'Create Announcement'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={24} weight="bold" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Title</label>
                  <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Message (Max 70 chars recommended for banner)</label>
                  <textarea value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} required minLength={20} rows="3" className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none resize-none"></textarea>
                  <p className="text-xs text-gray-400 text-right mt-1">{formData.message.length}/70 (Min 20)</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Visible To</label>
                    <select value={formData.visibleTo} onChange={e => setFormData({...formData, visibleTo: e.target.value})} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none bg-white">
                      <option value="ALL">All Users</option>
                      <option value="APPLICANTS">Applicants Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Expires At (Optional)</label>
                    <input type="date" value={formData.expiresAt} onChange={e => setFormData({...formData, expiresAt: e.target.value})} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                </div>
              </div>
              
              <div className="mt-8 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2.5 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors">Cancel</button>
                <button type="submit" disabled={submitting} className="px-6 py-2.5 bg-accent text-white font-bold rounded-xl hover:bg-accent-hover transition-colors shadow-sm disabled:opacity-70">
                  {submitting ? 'Saving...' : 'Save Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Announcements;
