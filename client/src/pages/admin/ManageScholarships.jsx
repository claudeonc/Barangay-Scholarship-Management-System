import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import client from '../../api/client';
import { ArrowLeftIcon as ArrowLeft, XIcon as X, Trash, PencilSimple } from '@phosphor-icons/react';

const ManageScholarships = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [scholarships, setScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '', description: '', slots: '', allowanceAmount: '', 
    applicationStart: '', applicationEnd: '', minGwa: '', maxIncome: ''
  });

  const fetchScholarships = async () => {
    try {
      const res = await client.get('/scholarships');
      setScholarships(res.data);
      return res.data;
    } catch (err) {
      console.error(err);
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const data = await fetchScholarships();
      const editParam = searchParams.get('edit');
      if (editParam && data.length > 0) {
        const toEdit = data.find(s => s.id === parseInt(editParam));
        if (toEdit) {
          handleEditClick(toEdit);
          setSearchParams({});
        }
      }
    };
    init();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setFormData({
      name: '', description: '', slots: '', allowanceAmount: '', 
      applicationStart: '', applicationEnd: '', minGwa: '', maxIncome: ''
    });
    setEditId(null);
  };

  const handleEditClick = (scholarship) => {
    setEditId(scholarship.id);
    setFormData({
      name: scholarship.name,
      description: scholarship.description,
      slots: scholarship.slots,
      allowanceAmount: scholarship.allowanceAmount,
      applicationStart: new Date(scholarship.applicationStart).toISOString().split('T')[0],
      applicationEnd: new Date(scholarship.applicationEnd).toISOString().split('T')[0],
      minGwa: scholarship.criteria?.minGwa || '',
      maxIncome: scholarship.criteria?.maxMonthlyIncome || ''
    });
    setShowModal(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await client.put(`/admin/scholarships/${editId}`, formData);
      } else {
        await client.post('/admin/scholarships', formData);
      }
      setShowModal(false);
      fetchScholarships();
      resetForm();
    } catch (err) {
      alert(`Failed to ${editId ? 'update' : 'create'} scholarship`);
    }
  };

  const toggleStatus = async (id) => {
    try {
      await client.put(`/admin/scholarships/${id}/toggle`);
      fetchScholarships();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this scholarship?')) return;
    try {
      await client.delete(`/admin/scholarships/${id}`);
      fetchScholarships();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete scholarship');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
            title="Go Back"
          >
            <ArrowLeft size={28} weight="bold" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Scholarships</h1>
            <p className="text-gray-500 mt-1">Create, update, and monitor available scholarships.</p>
          </div>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="px-4 py-2 bg-accent text-white rounded-xl font-medium shadow-sm hover:bg-accent-hover transition-colors"
        >
          + New Scholarship
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full p-8 text-center text-gray-500">Loading...</div>
        ) : scholarships.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 bg-white rounded-2xl border border-gray-100">No scholarships found.</div>
        ) : (
          scholarships.map(scholarship => (
            <div key={scholarship.id} className={`bg-white rounded-2xl shadow-sm border overflow-hidden flex flex-col ${scholarship.isActive ? 'border-gray-200' : 'border-gray-200 opacity-75 grayscale'}`}>
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-gray-900 text-lg">{scholarship.name}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${scholarship.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {scholarship.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mb-4 line-clamp-2">{scholarship.description}</p>
                <div className="space-y-2 text-sm text-gray-600">
                  <p><strong>Slots:</strong> {scholarship.slots}</p>
                  <p><strong>Allowance:</strong> ₱{scholarship.allowanceAmount.toLocaleString()}</p>
                  <p><strong>Deadline:</strong> {new Date(scholarship.applicationEnd).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex justify-between items-center mt-auto">
                <button 
                  onClick={() => toggleStatus(scholarship.id)}
                  className={`text-sm font-medium px-4 py-2 rounded-lg transition-colors border-2 ${scholarship.isActive ? 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200' : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'}`}
                >
                  {scholarship.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleEditClick(scholarship)}
                    className="p-2 rounded-lg bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                    title="Edit"
                  >
                    <PencilSimple size={20} weight="bold" />
                  </button>
                  <button 
                    onClick={() => handleDelete(scholarship.id)}
                    className="p-2 rounded-lg bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                    title="Delete"
                  >
                    <Trash size={20} weight="bold" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-gray-900">{editId ? 'Edit Scholarship' : 'Create New Scholarship'}</h2>
              <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleModalSubmit} className="p-6 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Scholarship Name</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea name="description" rows="3" value={formData.description} onChange={handleChange} required maxLength={450} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"></textarea>
                  <p className={`text-xs mt-1 text-right ${formData.description.length >= 450 ? 'text-red-500 font-medium' : 'text-gray-400'}`}>{formData.description.length}/450</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Slots Available</label>
                    <input type="number" name="slots" value={formData.slots} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Allowance Amount (₱)</label>
                    <input type="number" name="allowanceAmount" value={formData.allowanceAmount} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                    <input type="date" name="applicationStart" value={formData.applicationStart} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date (Deadline)</label>
                    <input type="date" name="applicationEnd" value={formData.applicationEnd} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                </div>
                <div className="border-t border-gray-100 pt-4 mt-4">
                  <h4 className="font-bold text-gray-900 mb-4">Eligibility Criteria</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Minimum GWA Requirement</label>
                      <input type="number" step="0.01" name="minGwa" value={formData.minGwa} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Maximum Household Income (₱)</label>
                      <input type="number" name="maxIncome" value={formData.maxIncome} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="px-6 py-2 text-gray-600 font-medium hover:bg-gray-50 rounded-xl transition-colors">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-accent text-white font-bold rounded-xl hover:bg-accent-hover transition-colors">{editId ? 'Update Scholarship' : 'Create Scholarship'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageScholarships;
