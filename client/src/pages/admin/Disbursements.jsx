import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { CheckCircleIcon as CheckCircle, ArrowLeft, CurrencyCircleDollar, Check, XIcon as X, Bank, Wallet, MagnifyingGlass, Trash, FunnelIcon as Funnel } from '@phosphor-icons/react';

const Disbursements = () => {
  const navigate = useNavigate();
  const [scholarships, setScholarships] = useState([]);
  const [pendingApps, setPendingApps] = useState([]);
  const [processingDisb, setProcessingDisb] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [processingAction, setProcessingAction] = useState(null); // 'deposit' or 'release'
  const [processingId, setProcessingId] = useState(null);
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'processing'
  const [searchQuery, setSearchQuery] = useState('');

  // Filters
  const [filterScholarship, setFilterScholarship] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL', 'NEW', 'FUNDED'

  // Payment Details Modal
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [adminPaymentDetails, setAdminPaymentDetails] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('GCash');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [paymentVerificationCode, setPaymentVerificationCode] = useState('');
  const [accountToRemove, setAccountToRemove] = useState(null);
  const [removeVerificationCode, setRemoveVerificationCode] = useState('');

  const [modalState, setModalState] = useState({
    isOpen: false,
    type: 'confirm', // 'confirm', 'success', 'error', 'deposit'
    actionType: '', // 'release' or 'complete'
    targetId: null,
    amount: null,
    message: ''
  });

  const [verificationCode, setVerificationCode] = useState('');
  const [selectedAdminPayment, setSelectedAdminPayment] = useState('');

  const fetchData = async () => {
    try {
      const [scholRes, pendRes, procRes] = await Promise.all([
        client.get('/scholarships'),
        client.get('/admin/disbursements/pending'),
        client.get('/admin/disbursements/processing')
      ]);
      setScholarships(scholRes.data);
      setPendingApps(pendRes.data);
      setProcessingDisb(procRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const savedDetails = localStorage.getItem('admin_payment_methods');
    if (savedDetails) {
      setAdminPaymentDetails(JSON.parse(savedDetails));
    }
  }, []);

  const handleSavePaymentDetail = (e) => {
    e.preventDefault();
    const newDetail = { paymentMethod, accountName, accountNumber };
    const updatedDetails = [...adminPaymentDetails, newDetail];
    setAdminPaymentDetails(updatedDetails);
    localStorage.setItem('admin_payment_methods', JSON.stringify(updatedDetails));

    // reset form
    setAccountName('');
    setAccountNumber('');
    setPaymentVerificationCode('');
  };

  const confirmRemovePaymentDetail = () => {
    if (accountToRemove === null) return;
    const updated = [...adminPaymentDetails];
    updated.splice(accountToRemove, 1);
    setAdminPaymentDetails(updated);
    localStorage.setItem('admin_payment_methods', JSON.stringify(updated));
    setAccountToRemove(null);
    setRemoveVerificationCode('');
  };

  const handleActionClick = (actionType, targetId, amount) => {
    setVerificationCode(''); // Reset for new action
    if (adminPaymentDetails.length === 1) {
      setSelectedAdminPayment(adminPaymentDetails[0].paymentMethod + ' - ' + adminPaymentDetails[0].accountNumber);
    } else {
      setSelectedAdminPayment('');
    }

    let type = 'confirm';
    let message = '';

    if (actionType === 'deposit') {
      type = 'deposit';
    } else if (actionType === 'release') {
      message = `Are you sure you want to release ₱${amount.toLocaleString()} to this applicant?`;
    } else if (actionType === 'complete') {
      message = `Are you sure you want to finalize the transfer of ₱${amount.toLocaleString()}?`;
    }

    setModalState({
      isOpen: true,
      type,
      actionType,
      targetId,
      amount,
      message
    });
  };

  const executeAction = async () => {
    const { actionType, targetId, amount } = modalState;

    // Close modal immediately so the user sees the button loading
    setModalState({ isOpen: false, type: 'confirm', actionType: '', targetId: null, amount: null, message: '' });
    setProcessing(true);
    setProcessingAction(actionType);
    setProcessingId(targetId);

    try {
      if (actionType === 'deposit') {
        await client.post(`/admin/scholarships/${targetId}/deposit`, {
          amount: amount
        });
      } else if (actionType === 'release') {
        await client.post('/admin/disbursements', {
          applicationId: targetId,
          amount: amount,
          remarks: 'Initial scholarship allowance released.'
        });
      } else {
        await client.post(`/admin/disbursements/${targetId}/release`);
      }

      await fetchData(); // Refresh list
    } catch (err) {
      setModalState({
        isOpen: true,
        type: 'error',
        actionType: '',
        targetId: null,
        amount: null,
        message: err.response?.data?.message || 'Action failed. Please try again.'
      });
    } finally {
      setProcessing(false);
      setProcessingAction(null);
      setProcessingId(null);
    }
  };

  const closeModal = () => {
    if (!processing) {
      setModalState({ isOpen: false, type: 'confirm', actionType: '', targetId: null, amount: null, message: '' });
    }
  };

  // Filter pending apps
  const filteredApps = pendingApps.filter(app => {
    // Hide applications that already have a pending/processing disbursement from the first tab
    if (app.disbursement) return false;

    if (filterScholarship !== 'ALL' && app.scholarshipId.toString() !== filterScholarship) return false;

    const maxFunding = Number(app.scholarship.allowanceAmount) * Number(app.scholarship.slots);
    const currentBalance = Number(app.scholarship.fundingBalance || 0);
    if (filterStatus === 'FUNDED') {
      return currentBalance >= Number(app.scholarship.allowanceAmount);
    } else if (filterStatus === 'PARTIAL') {
      return currentBalance < Number(app.scholarship.allowanceAmount);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = (app.applicant.profile?.firstName + ' ' + app.applicant.profile?.lastName).toLowerCase().includes(q);
      const matchEmail = app.applicant.email.toLowerCase().includes(q);
      if (!matchName && !matchEmail) return false;
    }

    return true;
  });

  // Filter processing disbursements
  const filteredProcessing = processingDisb.filter(disb => {
    if (filterScholarship !== 'ALL' && disb.scholarshipId.toString() !== filterScholarship) return false;

    if (filterStatus === 'PENDING' && disb.disbursementStatus !== 'PENDING') return false;
    if (filterStatus === 'PROCESSING' && disb.disbursementStatus !== 'PROCESSING') return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = (disb.applicant.profile?.firstName + ' ' + disb.applicant.profile?.lastName).toLowerCase().includes(q);
      const matchEmail = disb.applicant.email.toLowerCase().includes(q);
      if (!matchName && !matchEmail) return false;
    }

    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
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
            <h1 className="text-3xl font-bold text-gray-900">Disbursements & Funding</h1>
            <p className="text-gray-500 mt-1">Manage and pre-release applicant disbursements.</p>
          </div>
        </div>
        <button
          onClick={() => setShowPaymentModal(true)}
          className="px-4 py-2 border-2 border-accent text-accent bg-white rounded-xl font-medium shadow-sm hover:bg-accent hover:text-white transition-colors flex items-center gap-2"
        >
          <Bank size={20} weight="fill" />
          Manage Payment Details
        </button>
      </div>


      {/* Action Modal */}
      {modalState.isOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden transform transition-all animate-in fade-in zoom-in duration-200">
            {modalState.type === 'deposit' ? (
              <>
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
                  <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <CurrencyCircleDollar className="text-accent" weight="fill" />
                    Deposit Funds to Scholarship
                  </h2>
                  <button onClick={closeModal} className="text-accent hover:text-accent-hover transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <div className="p-6">
                  <form onSubmit={(e) => { e.preventDefault(); executeAction(); }} className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4 flex justify-between items-center">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Amount to Deposit</p>
                        <p className="font-bold text-gray-900 text-xl">₱{modalState.amount?.toLocaleString()}</p>
                      </div>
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
                        <p className="text-xs text-red-500 mt-1">Please manage payment details to add an account first.</p>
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

                    {adminPaymentDetails.length === 0 ? (
                      <div className="flex pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            closeModal();
                            setShowPaymentModal(true);
                          }}
                          className="w-full py-2.5 bg-accent text-white hover:bg-accent-hover rounded-xl transition-colors font-medium"
                        >
                          Manage Payment Details
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-3 pt-4">
                        <button
                          type="button"
                          onClick={closeModal}
                          disabled={processing}
                          className="flex-1 py-2.5 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors font-medium disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={processing || verificationCode.length !== 6 || !selectedAdminPayment}
                          className="flex-1 py-2.5 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                        >
                          {processing ? (modalState.type === 'deposit' ? 'Depositing...' : 'Processing...') : 'Confirm Deposit'}
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              </>
            ) : (
              <div className="p-6">
                <h3 className={`text-xl font-bold mb-2 ${modalState.type === 'error' ? 'text-red-600' : 'text-gray-900'}`}>
                  {modalState.type === 'confirm' ? 'Confirm Action' : modalState.type === 'success' ? 'Success' : 'Error'}
                </h3>
                <p className="text-gray-600 mb-8 text-lg">{modalState.message}</p>

                <div className="flex justify-end gap-3">
                  {modalState.type === 'confirm' ? (
                    <>
                      <button
                        onClick={closeModal}
                        disabled={processing}
                        className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors font-medium disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={executeAction}
                        disabled={processing}
                        className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl transition-colors font-medium flex items-center gap-2 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                      >
                        {processing ? 'Processing...' : 'Confirm'}
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={closeModal}
                      className="px-5 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl transition-colors font-medium"
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Details Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Bank className="text-accent" weight="fill" />
                Admin Payment Accounts
              </h2>
              <button onClick={() => { setShowPaymentModal(false); setAccountToRemove(null); setRemoveVerificationCode(''); }} className="text-accent hover:text-accent-hover transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {accountToRemove !== null ? (
              <div className="p-6 sm:p-8">
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6">
                  <h3 className="text-lg font-bold text-red-700 mb-2">Confirm Account Removal</h3>
                  <p className="text-sm text-red-600/80 mb-5">
                    Are you sure you want to remove the <strong>{adminPaymentDetails[accountToRemove].paymentMethod}</strong> account ending in <strong>{adminPaymentDetails[accountToRemove].accountNumber.slice(-4)}</strong>?
                  </p>
                  <div className="mb-5">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code (Demo)</label>
                    <input
                      type="text"
                      className="w-full max-w-xs px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/50"
                      value={removeVerificationCode}
                      onChange={(e) => setRemoveVerificationCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code sent to your device"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => { setAccountToRemove(null); setRemoveVerificationCode(''); }}
                      className="px-5 py-2 text-gray-600 bg-white border border-gray-200 font-medium rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmRemovePaymentDetail}
                      disabled={removeVerificationCode.length !== 6}
                      className="px-5 py-2 bg-red-600 text-white font-medium rounded-xl hover:bg-red-700 transition-colors disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                    >
                      Confirm Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-8">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
                  <div className="md:col-span-7 border border-gray-200 shadow-sm rounded-2xl p-6 sm:p-8 bg-gray-50/30">
                    <form onSubmit={handleSavePaymentDetail} className="space-y-4">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Register {paymentMethod} Details</h3>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                        <input
                          type="text"
                          className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                          value={accountName}
                          onChange={(e) => setAccountName(e.target.value.replace(/[^a-zA-Z\s.\-']/g, ''))}
                          placeholder="e.g. Juan Dela Cruz"
                          maxLength={100}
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
                          maxLength={11}
                          title="Please enter exactly 11 digits"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code (Demo)</label>
                        <input
                          type="text"
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none transition-shadow"
                          value={paymentVerificationCode}
                          onChange={(e) => setPaymentVerificationCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="Enter 6-digit code sent to your device"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          required
                        />
                      </div>
                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={paymentVerificationCode.length !== 6 || !accountName || !accountNumber}
                          className="px-6 py-2.5 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed shadow-sm"
                        >
                          Save Account
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="md:col-span-5">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Select Payment Method</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {['GCash', 'Maya', 'BDO', 'BPI'].map((method) => {
                        const isSelected = paymentMethod === method;
                        const savedDetail = adminPaymentDetails.find(d => d.paymentMethod === method);
                        const isRegistered = !!savedDetail;
                        return (
                          <div
                            key={method}
                            onClick={() => {
                              if (!isRegistered) setPaymentMethod(method);
                            }}
                            className={`group p-4 rounded-xl flex flex-col items-center justify-center gap-3 transition-all duration-200 border-2 aspect-[4/3] relative overflow-hidden ${isRegistered ? 'cursor-pointer border-green-500 bg-green-50/30 hover:border-red-500 hover:bg-red-50/30' : 'cursor-pointer'
                              } ${isSelected && !isRegistered ? 'border-accent bg-accent/5 ring-4 ring-accent/10' :
                                !isRegistered ? 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm' : ''
                              }`}
                          >
                            {isSelected && !isRegistered && (
                              <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-accent flex items-center justify-center shadow-sm text-white animate-in zoom-in duration-200">
                                <Check size={14} weight="bold" />
                              </div>
                            )}
                            <img
                              src={
                                method === 'GCash' ? '/logos/gcash.png' :
                                  method === 'Maya' ? '/logos/maya.png' :
                                    method === 'BDO' ? '/logos/bdo.png' :
                                      method === 'BPI' ? '/logos/bpi.png' : ''
                              }
                              alt={`${method} logo`}
                              className="w-14 h-14 object-contain drop-shadow-sm"
                            />
                            <span className={`font-bold tracking-wide ${isSelected && !isRegistered ? 'text-accent' : isRegistered ? 'text-gray-500' : 'text-gray-700'}`}>
                              {method}
                            </span>

                            {isRegistered && (
                              <div className="absolute inset-0 rounded-xl z-10 flex flex-col items-center justify-center group-hover:backdrop-blur-[2px] group-hover:bg-white/60 transition-all duration-300">
                                {/* Not Hovering State */}
                                <div className="absolute top-2 right-2 opacity-100 group-hover:opacity-0 transition-opacity duration-300 pointer-events-none">
                                  <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 bg-green-100 text-green-700 border border-green-200 rounded-full shadow-sm">
                                    Active
                                  </span>
                                </div>
                                {/* Hovering State */}
                                <div
                                  className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAccountToRemove(adminPaymentDetails.indexOf(savedDetail));
                                  }}
                                >
                                  <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center shadow-sm hover:bg-red-200 hover:scale-110 transition-transform">
                                    <Trash size={24} weight="fill" />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      {/* Main Content */}
      <div className="space-y-6">
        {/* Search & Filter Bar */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search applicants by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 transition-shadow text-sm"
              maxLength="100"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
            <div className="relative w-full sm:max-w-[250px]">
              <Funnel className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <select
                value={filterScholarship}
                onChange={(e) => setFilterScholarship(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
              >
                <option value="ALL">All Scholarships</option>
                {scholarships.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="relative w-full sm:max-w-[250px]">
              <Funnel className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              {activeTab === 'pending' ? (
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
                >
                  <option value="ALL">All Status</option>
                  <option value="PARTIAL">Not Funded (Deposit)</option>
                  <option value="FUNDED">Funded (Pre-Release)</option>
                </select>
              ) : (
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
                >
                  <option value="ALL">All Status</option>
                  <option value="PENDING">Pending</option>
                  <option value="PROCESSING">Final Release</option>
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Tab & List Wrapper */}
        <div className="flex flex-col gap-4">
          {/* Tabs */}
          <div className="flex justify-start">
          <div className="flex bg-gray-200 p-1.5 rounded-2xl w-full sm:w-auto">
            <button
              onClick={() => { setActiveTab('pending'); setFilterStatus('ALL'); }}
              className={`flex-1 sm:flex-none px-6 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${activeTab === 'pending'
                ? 'bg-white text-accent shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
                }`}
            >
              Pre-Release ({filteredApps.length})
            </button>
            <button
              onClick={() => { setActiveTab('processing'); setFilterStatus('ALL'); }}
              className={`flex-1 sm:flex-none px-6 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${activeTab === 'processing'
                ? 'bg-white text-accent shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
                }`}
            >
              Final Release Requests ({filteredProcessing.length})
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <LoadingSpinner text="Loading data..." />
          ) : activeTab === 'pending' ? (
            filteredApps.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">Nothing to show</h3>
                <p className="text-gray-500">There are no applications matching your filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-100 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Applicant</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Scholarship</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Amount</th>
                      <th className="relative px-6 py-3"><span className="sr-only">Action</span></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredApps.map((app) => {
                      const currentBalance = Number(app.scholarship.fundingBalance || 0);
                      const allowance = Number(app.scholarship.allowanceAmount);
                      const maxFunding = allowance * Number(app.scholarship.slots);
                      const isFunded = currentBalance >= allowance;
                      return (
                        <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{app.applicant.profile?.lastName}, {app.applicant.profile?.firstName}</div>
                            <div className="text-sm text-gray-500">{app.applicant.email}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{app.scholarship.name}</div>
                            <div className={`text-xs ${isFunded ? 'text-green-600' : 'text-red-500'} font-medium`}>
                              Bal: ₱{app.scholarship.fundingBalance?.toLocaleString() || 0}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap font-bold text-gray-900">
                            ₱{app.scholarship.allowanceAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            {!isFunded ? (
                              <button
                                onClick={() => handleActionClick('deposit', app.scholarshipId, maxFunding)}
                                disabled={processing}
                                className={`w-32 px-0 py-2 rounded-lg transition-colors shadow-sm font-medium ${processing
                                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed border-2 border-transparent'
                                  : 'bg-accent hover:bg-accent-hover text-white border-2 border-transparent'
                                  }`}
                              >
                                {processing && processingAction === 'deposit' && processingId === app.scholarshipId ? 'Depositing...' : 'Deposit'}
                              </button>
                            ) : (
                              <button
                                onClick={() => handleActionClick('release', app.id, app.scholarship.allowanceAmount)}
                                disabled={processing}
                                className={`w-32 px-0 py-2 rounded-lg transition-colors shadow-sm font-medium ${processing
                                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed border-2 border-transparent'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white border-2 border-transparent'
                                  }`}
                              >
                                {processing && processingAction === 'release' && processingId === app.id ? 'Releasing...' : 'Pre-Release'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            filteredProcessing.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CurrencyCircleDollar className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">No Final Requests</h3>
                <p className="text-gray-500">Applicants have not requested any withdrawals yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-100 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Applicant</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Payment Details</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Amount</th>
                      <th className="relative px-6 py-3"><span className="sr-only">Action</span></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredProcessing.map((disb) => (
                      <tr key={disb.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{disb.application.applicant.profile?.lastName}, {disb.application.applicant.profile?.firstName}</div>
                          <div className="text-sm text-gray-500">{disb.scholarship.name}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-gray-900">{disb.paymentMethod}</div>
                          <div className="text-sm text-gray-700">{disb.accountName}</div>
                          <div className="text-xs text-gray-500 font-mono">{disb.accountNumber}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap font-bold text-gray-900">
                          ₱{disb.amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          {disb.disbursementStatus === 'PENDING' ? (
                            <div className="w-48 px-0 py-2 rounded-lg border-2 border-yellow-500 text-yellow-600 bg-white font-medium flex items-center justify-center ml-auto cursor-default">
                              Pending
                            </div>
                          ) : (
                            <button
                              onClick={() => handleActionClick('complete', disb.id, disb.amount)}
                              disabled={processing}
                              className="w-48 text-white bg-green-600 hover:bg-green-700 px-0 py-2 rounded-lg transition-colors shadow-sm disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed flex items-center justify-center gap-2 ml-auto"
                            >
                              <Check weight="bold" /> Complete Transfer
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
        </div>
      </div>
    </div>
  );
};

export default Disbursements;
