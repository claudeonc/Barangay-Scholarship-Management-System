import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { ArrowLeftIcon as ArrowLeft, XIcon as X, Trash, PencilSimple, Wallet, CheckCircle, CaretDownIcon as CaretDown } from '@phosphor-icons/react';
import { INCOME_RANGES } from '../../constants/income';
import { useConfirm } from '../../context/ConfirmContext';

const ManageScholarships = () => {
  const navigate = useNavigate();
  const { showConfirm } = useConfirm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [scholarships, setScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Deposit State
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedScholarshipForDeposit, setSelectedScholarshipForDeposit] = useState(null);
  const [adminPaymentDetails, setAdminPaymentDetails] = useState([]);
  const [isRegisteringPayment, setIsRegisteringPayment] = useState(false);

  // Registration Form State
  const [paymentMethod, setPaymentMethod] = useState('GCash');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [paymentVerificationCode, setPaymentVerificationCode] = useState('');

  // Deposit Form State
  const [depositAmount, setDepositAmount] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [processingDeposit, setProcessingDeposit] = useState(false);
  const [selectedAdminPayment, setSelectedAdminPayment] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  // Feedback Modal State
  const [feedbackModal, setFeedbackModal] = useState({ isOpen: false, type: '', message: '' });

  // Form State
  const [formData, setFormData] = useState({
    name: '', description: '', slots: '', allowanceAmount: '',
    disbursementFrequency: 'ONE_TIME',
    applicationStart: '', applicationEnd: '', minGwa: '', maxIncome: ''
  });

  const fetchScholarships = async () => {
    try {
      const res = await client.get('/admin/scholarships');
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

    // Load Admin Payment Details from localStorage
    const savedDetails = localStorage.getItem('admin_payment_methods');
    if (savedDetails) {
      setAdminPaymentDetails(JSON.parse(savedDetails));
    }
  }, []);

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (['name'].includes(name)) {
      value = value.replace(/[^a-zA-Z0-9\s.\-']/g, ''); // Added 0-9 because scholarship names often have numbers
    }
    setFormData({ ...formData, [name]: value });
  };

  const resetForm = () => {
    setFormData({
      name: '', description: '', slots: '', allowanceAmount: '',
      disbursementFrequency: 'ONE_TIME',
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
      disbursementFrequency: scholarship.disbursementFrequency || 'ONE_TIME',
      applicationStart: new Date(scholarship.applicationStart).toISOString().split('T')[0],
      applicationEnd: new Date(scholarship.applicationEnd).toISOString().split('T')[0],
      minGwa: scholarship.criteria?.minGwa || '',
      maxIncome: scholarship.criteria?.maxMonthlyIncome || ''
    });
    setShowModal(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) {
        await client.put(`/admin/scholarships/${editId}`, formData);
      } else {
        await client.post('/admin/scholarships', formData);
      }
      setShowModal(false);
      fetchScholarships();
      resetForm();
      setFeedbackModal({
        isOpen: true,
        type: 'success',
        message: `Successfully ${editId ? 'updated' : 'created'} scholarship.`
      });
    } catch (err) {
      setFeedbackModal({
        isOpen: true,
        type: 'error',
        message: err.response?.data?.message || `Failed to ${editId ? 'update' : 'create'} scholarship`
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (id) => {
    setTogglingId(id);
    try {
      await client.put(`/admin/scholarships/${id}/toggle`);
      await fetchScholarships();
    } catch (err) {
      setFeedbackModal({
        isOpen: true,
        type: 'error',
        message: 'Failed to update status'
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm('Are you sure you want to delete this scholarship?');
    if (!confirmed) return;
    try {
      await client.delete(`/admin/scholarships/${id}`);
      fetchScholarships();
    } catch (err) {
      setFeedbackModal({
        isOpen: true,
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete scholarship'
      });
    }
  };

  const openDepositModal = (scholarship) => {
    setSelectedScholarshipForDeposit(scholarship);
    setShowDepositModal(true);
    setDepositAmount(scholarship.allowanceAmount * scholarship.slots);
    setVerificationCode('');

    if (adminPaymentDetails.length === 1) {
      setSelectedAdminPayment(adminPaymentDetails[0].paymentMethod + ' - ' + adminPaymentDetails[0].accountNumber);
    } else {
      setSelectedAdminPayment('');
    }

    setIsRegisteringPayment(false);
  };

  const handleSavePaymentDetail = (e) => {
    e.preventDefault();
    const newDetail = { paymentMethod, accountName, accountNumber };
    const updatedDetails = [...adminPaymentDetails, newDetail];
    setAdminPaymentDetails(updatedDetails);
    localStorage.setItem('admin_payment_methods', JSON.stringify(updatedDetails));

    // Clear form
    setAccountName('');
    setAccountNumber('');
    setPaymentVerificationCode('');

    // Switch to deposit view
    setIsRegisteringPayment(false);
    setDepositAmount(selectedScholarshipForDeposit.allowanceAmount * selectedScholarshipForDeposit.slots);
  };

  const handleExecuteDeposit = async (e) => {
    e.preventDefault();
    if (!depositAmount || !verificationCode) return;

    setProcessingDeposit(true);
    try {
      await client.post(`/admin/scholarships/${selectedScholarshipForDeposit.id}/deposit`, {
        amount: parseFloat(depositAmount)
      });
      setShowDepositModal(false);
      setFeedbackModal({
        isOpen: true,
        type: 'success',
        message: 'Funds successfully deposited.'
      });
      fetchScholarships();
    } catch (err) {
      console.error(err);
      setFeedbackModal({
        isOpen: true,
        type: 'error',
        message: 'Failed to deposit funds.'
      });
    } finally {
      setProcessingDeposit(false);
    }
  };

  const minStartString = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  })();

  const minEndString = (() => {
    if (!formData.applicationStart) return '';
    const d = new Date(formData.applicationStart);
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().split('T')[0];
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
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
          <div className="col-span-full"><LoadingSpinner text="Loading..." /></div>
        ) : scholarships.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 bg-white rounded-2xl border border-gray-100">No scholarships found.</div>
        ) : (
          scholarships.map(scholarship => (
            <div key={scholarship.id} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
              <div className={`p-6 flex-1 transition-all ${scholarship.isActive ? '' : 'opacity-75 grayscale'}`}>
                <div className="flex justify-between items-start gap-4 mb-2">
                  <h3 className="font-bold text-gray-900 text-lg leading-tight line-clamp-2">{scholarship.name}</h3>
                  <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium ${scholarship.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {scholarship.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mb-4 line-clamp-2">{scholarship.description}</p>
                <div className="space-y-2 text-sm text-gray-600">
                  <p><strong>Slots:</strong> {scholarship.slots}</p>
                  <p className="capitalize"><strong>Allowance:</strong> ₱{scholarship.allowanceAmount.toLocaleString()} ({scholarship.disbursementFrequency?.replace('_', ' ').toLowerCase() || 'one time'})</p>
                  <p><strong>Deadline:</strong> {new Date(scholarship.applicationEnd).toLocaleDateString()}</p>
                  <p><strong>Funding Balance:</strong> ₱{scholarship.fundingBalance?.toLocaleString() || 0}</p>
                </div>
              </div>
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex justify-between items-center mt-auto">
                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleStatus(scholarship.id)}
                    disabled={togglingId === scholarship.id}
                    className={`text-sm font-medium w-28 py-2 rounded-lg transition-colors border-2 ${scholarship.isActive
                        ? 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                      } disabled:opacity-50`}
                  >
                    {togglingId === scholarship.id
                      ? 'Loading...'
                      : scholarship.isActive ? 'Deactivate' : 'Activate'
                    }
                  </button>
                  {scholarship.fundingBalance > 0 ? (
                    <div className="text-sm font-medium w-28 py-2 rounded-lg border-2 bg-white text-green-600 border-green-500 flex items-center justify-center cursor-default">
                      Funded
                    </div>
                  ) : (
                    <button
                      onClick={() => openDepositModal(scholarship)}
                      className="text-sm font-medium w-28 py-2 rounded-lg transition-colors border-2 bg-accent text-white border-accent hover:bg-accent-hover hover:border-accent-hover"
                    >
                      Deposit
                    </button>
                  )}
                </div>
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

      {/* Deposit/Payment Registration Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Wallet className="text-accent" weight="fill" />
                {isRegisteringPayment ? 'Register Payment Details' : 'Deposit Funds'}
              </h2>
              <button onClick={() => setShowDepositModal(false)} className="text-accent hover:text-accent-hover transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {isRegisteringPayment ? (
                <form onSubmit={handleSavePaymentDetail} className="space-y-4">
                  <p className="text-sm text-gray-500 mb-4">Please register your payment details to manage external fund deposits.</p>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                    <select
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      <option value="GCash">GCash</option>
                      <option value="Maya">Maya</option>
                      <option value="BDO">BDO</option>
                      <option value="BPI">BPI</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value.replace(/[^a-zA-Z\s.\-']/g, ''))}
                      placeholder="e.g. Juan Dela Cruz"
                      maxLength="100"
                      pattern="^[a-zA-Z\s\.\-']+$"
                      title="Only letters, spaces, dots, and dashes are allowed"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
                      placeholder="e.g. 09123456789"
                      inputMode="numeric"
                      pattern="[0-9]{11}"
                      maxLength="11"
                      title="Please enter exactly 11 digits"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code (Demo)</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                      value={paymentVerificationCode}
                      onChange={(e) => setPaymentVerificationCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code sent to your device"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={paymentVerificationCode.length !== 6 || !accountName || !accountNumber}
                    className="w-full mt-4 py-2.5 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50"
                  >
                    Register Details
                  </button>
                </form>
              ) : (
                <form onSubmit={handleExecuteDeposit} className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4">
                    <p className="text-sm text-gray-500 mb-1">Depositing to:</p>
                    <p className="font-bold text-gray-900">{selectedScholarshipForDeposit?.name}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount to Deposit (₱)</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none font-bold text-lg bg-gray-100 text-gray-600 cursor-not-allowed focus:outline-none pointer-events-none"
                      value={depositAmount}
                      disabled
                    />
                    <p className="text-xs text-gray-500 mt-1">Fixed at Allowance (₱{selectedScholarshipForDeposit?.allowanceAmount}) x Slots ({selectedScholarshipForDeposit?.slots})</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Select Payment Source</label>
                    <select
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none disabled:bg-gray-100 disabled:text-gray-400"
                      value={selectedAdminPayment}
                      onChange={(e) => setSelectedAdminPayment(e.target.value)}
                      required
                      disabled={adminPaymentDetails.length === 0}
                    >
                      <option value="" disabled>Select an account</option>
                      {adminPaymentDetails.map((detail, idx) => (
                        <option key={idx} value={detail.paymentMethod + ' - ' + detail.accountNumber}>
                          {detail.paymentMethod} ({detail.accountNumber}) - {detail.accountName}
                        </option>
                      ))}
                    </select>
                    {adminPaymentDetails.length === 0 && (
                      <p className="text-xs text-red-500 mt-1">Please register payment details to add an account first.</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code (Demo)</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code sent to your device"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={processingDeposit || !depositAmount || verificationCode.length !== 6 || !selectedAdminPayment}
                    className="w-full mt-4 py-2.5 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50"
                  >
                    {processingDeposit ? 'Processing...' : 'Confirm Deposit'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Edit Scholarship Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {saving && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-50 flex items-center justify-center rounded-2xl">
                <LoadingSpinner text={editId ? "Updating scholarship..." : "Creating scholarship..."} />
              </div>
            )}
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-40">
              <h2 className="text-xl font-bold text-gray-900">{editId ? 'Edit Scholarship' : 'Create New Scholarship'}</h2>
              <button onClick={() => { setShowModal(false); resetForm(); }} className="text-accent hover:text-accent-hover transition-colors" disabled={saving}>
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleModalSubmit} className="p-6 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Scholarship Name</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} required maxLength="100" className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea name="description" rows="3" value={formData.description} onChange={handleChange} required maxLength={450} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"></textarea>
                  <p className={`text-xs mt-1 text-right ${formData.description.length >= 450 ? 'text-red-500 font-medium' : 'text-gray-400'}`}>{formData.description.length}/450</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Slots Available</label>
                    <input type="number" name="slots" min="1" max="50000" value={formData.slots} onChange={handleChange} onKeyDown={(e) => { if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault(); }} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Allowance Amount (₱)</label>
                    <input type="number" name="allowanceAmount" min="1" max="150000" value={formData.allowanceAmount} onChange={handleChange} onKeyDown={(e) => { if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault(); }} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Disbursement Frequency</label>
                    <div className="relative">
                      <select name="disbursementFrequency" value={formData.disbursementFrequency} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none appearance-none pr-10 bg-white">
                        <option value="ONE_TIME">One Time</option>
                        <option value="MONTHLY">Monthly</option>
                        <option value="QUARTERLY">Quarterly</option>
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                        <CaretDown weight="bold" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                    <input type="date" name="applicationStart" min={minStartString} value={formData.applicationStart} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date (Deadline)</label>
                    <input type="date" name="applicationEnd" min={minEndString} value={formData.applicationEnd} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none" />
                  </div>
                </div>
                <div className="border-t border-gray-100 pt-4 mt-4">
                  <h4 className="font-bold text-gray-900 mb-4">Eligibility Criteria</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Minimum GWA Requirement</label>
                      <div className="relative">
                        <select name="minGwa" value={formData.minGwa} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none appearance-none pr-10 bg-white">
                          <option value="" disabled>Select GWA</option>
                          <option value="1.00">1.00</option>
                          <option value="1.25">1.25</option>
                          <option value="1.50">1.50</option>
                          <option value="1.75">1.75</option>
                          <option value="2.00">2.00</option>
                          <option value="2.25">2.25</option>
                          <option value="2.50">2.50</option>
                          <option value="2.75">2.75</option>
                          <option value="3.00">3.00</option>
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                          <CaretDown weight="bold" />
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Maximum Household Income (₱)</label>
                      <div className="relative">
                        <select name="maxIncome" value={formData.maxIncome} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none appearance-none pr-10 bg-white">
                          <option value="" disabled>Select income range</option>
                          {INCOME_RANGES.map((range) => (
                            <option key={range.value} value={range.value}>{range.label}</option>
                          ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                          <CaretDown weight="bold" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="px-6 py-2 text-gray-600 font-medium hover:bg-gray-50 rounded-xl transition-colors" disabled={saving}>Cancel</button>
                <button type="submit" className="px-6 py-2 bg-accent text-white font-bold rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50" disabled={saving}>{editId ? 'Update Scholarship' : 'Create Scholarship'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Feedback Modal */}
      {feedbackModal.isOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full overflow-hidden transform transition-all animate-in fade-in zoom-in duration-200">
            <div className="p-6 text-center">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${feedbackModal.type === 'success' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                }`}>
                {feedbackModal.type === 'success' ? (
                  <CheckCircle size={32} weight="fill" />
                ) : (
                  <X size={32} weight="fill" />
                )}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {feedbackModal.type === 'success' ? 'Success' : 'Error'}
              </h3>
              <p className="text-gray-600 mb-6 text-lg">{feedbackModal.message}</p>

              <button
                onClick={() => setFeedbackModal({ isOpen: false, type: '', message: '' })}
                className="w-full py-2.5 bg-gray-100 text-gray-800 font-medium rounded-xl hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ManageScholarships;
