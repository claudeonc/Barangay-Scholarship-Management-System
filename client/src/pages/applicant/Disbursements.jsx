import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { CurrencyCircleDollar, ArrowLeft, Bank, Wallet, ExclamationMark, CheckCircle, Check, Trash, Plus, X, ShieldCheck, Hourglass, ArrowsClockwise } from '@phosphor-icons/react';

const Disbursements = () => {
  const navigate = useNavigate();
  const [disbursements, setDisbursements] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  // Multiple saved accounts (localStorage)
  const [savedAccounts, setSavedAccounts] = useState([]);

  // Default receiving account
  const [defaultAccountIdx, setDefaultAccountIdx] = useState(0);
  const [confirmDefaultModal, setConfirmDefaultModal] = useState({ isOpen: false, accountIdx: null });

  // Registration form
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [newPaymentMethod, setNewPaymentMethod] = useState('GCash');
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [registerVerificationCode, setRegisterVerificationCode] = useState('');

  // Delete account state
  const [accountToRemove, setAccountToRemove] = useState(null);
  const [removeVerificationCode, setRemoveVerificationCode] = useState('');

  // Withdraw modal
  const [withdrawModal, setWithdrawModal] = useState({ isOpen: false, disbId: null, amount: 0, scholarshipName: '' });
  const [selectedWithdrawAccount, setSelectedWithdrawAccount] = useState('');
  const [withdrawVerificationCode, setWithdrawVerificationCode] = useState('');

  // Modal State
  const [modalState, setModalState] = useState({
    isOpen: false,
    type: 'alert',
    message: '',
    onConfirm: null
  });

  const showAlert = (message) => {
    setModalState({ isOpen: true, type: 'alert', message, onConfirm: null });
  };

  const fetchData = async () => {
    try {
      const [disbRes, profRes] = await Promise.all([
        client.get('/applicant/disbursements'),
        client.get('/profile/me')
      ]);
      setDisbursements(disbRes.data);
      setProfile(profRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load saved accounts from localStorage
  useEffect(() => {
    fetchData();
    const stored = localStorage.getItem('applicant_payment_accounts');
    if (stored) {
      try { setSavedAccounts(JSON.parse(stored)); } catch { setSavedAccounts([]); }
    }
  }, []);

  const persistAccounts = (accounts) => {
    setSavedAccounts(accounts);
    localStorage.setItem('applicant_payment_accounts', JSON.stringify(accounts));
  };

  const handleRegisterAccount = (e) => {
    e.preventDefault();
    // Check for duplicate
    const exists = savedAccounts.some(
      a => a.paymentMethod === newPaymentMethod && a.accountNumber === newAccountNumber
    );
    if (exists) {
      showAlert('This account is already registered.');
      return;
    }
    if (savedAccounts.length >= 4) {
      showAlert('You can only register up to 4 payment accounts.');
      return;
    }
    const newAccount = {
      id: Date.now(),
      paymentMethod: newPaymentMethod,
      accountName: newAccountName,
      accountNumber: newAccountNumber,
    };
    persistAccounts([...savedAccounts, newAccount]);
    // Also update profile with the latest account (for backend compatibility)
    client.put('/applicant/disbursements/payment-details', {
      paymentMethod: newPaymentMethod,
      accountName: newAccountName,
      accountNumber: newAccountNumber
    }).catch(() => { });
    // Reset form
    setNewPaymentMethod('GCash');
    setNewAccountName('');
    setNewAccountNumber('');
    setRegisterVerificationCode('');
    setShowRegisterForm(false);
    showAlert('Account registered successfully!');
  };

  const confirmRemoveAccount = () => {
    if (accountToRemove === null) return;
    const updated = savedAccounts.filter((_, i) => i !== accountToRemove);
    persistAccounts(updated);
    // If we still have accounts, update profile to the first one
    if (updated.length > 0) {
      client.put('/applicant/disbursements/payment-details', {
        paymentMethod: updated[0].paymentMethod,
        accountName: updated[0].accountName,
        accountNumber: updated[0].accountNumber
      }).catch(() => { });
    } else {
      client.put('/applicant/disbursements/payment-details', {
        paymentMethod: null,
        accountName: null,
        accountNumber: null
      }).catch(() => { });
    }
    setAccountToRemove(null);
    setRemoveVerificationCode('');
    fetchData();
  };

  const confirmSetDefault = () => {
    const idx = confirmDefaultModal.accountIdx;
    if (idx === null) return;

    setDefaultAccountIdx(idx);
    const account = savedAccounts[idx];
    setConfirmDefaultModal({ isOpen: false, accountIdx: null });

    if (!account) return;
    client.put('/applicant/disbursements/payment-details', {
      paymentMethod: account.paymentMethod,
      accountName: account.accountName,
      accountNumber: account.accountNumber
    }).catch(() => { });
    showAlert(`${account.paymentMethod} set as the default receiving account.`);
  };

  const handleWithdraw = () => {
    if (!selectedWithdrawAccount) return;
    const account = savedAccounts.find(a => a.id.toString() === selectedWithdrawAccount);
    if (!account) return;

    setProcessing(true);
    client.post(`/applicant/disbursements/${withdrawModal.disbId}/withdraw`, {
      paymentMethod: account.paymentMethod,
      accountName: account.accountName,
      accountNumber: account.accountNumber
    })
      .then(() => {
        setWithdrawModal({ isOpen: false, disbId: null, amount: 0, scholarshipName: '' });
        setSelectedWithdrawAccount('');
        setWithdrawVerificationCode('');
        showAlert('Withdrawal requested successfully!');
        fetchData();
      })
      .catch((err) => {
        showAlert(err.response?.data?.message || 'Failed to request withdrawal.');
      })
      .finally(() => setProcessing(false));
  };

  if (loading) return <LoadingSpinner text="Loading your disbursements..." />;

  const pendingDisbursements = disbursements.filter(d => d.disbursementStatus === 'PENDING');
  const processingDisbursements = disbursements.filter(d => d.disbursementStatus === 'PROCESSING');
  const completedDisbursements = disbursements.filter(d => d.disbursementStatus === 'RELEASED');
  const totalReceived = completedDisbursements.reduce((sum, d) => sum + Number(d.amount), 0);

  return (
    <div className="max-w-5xl mx-auto pb-12 space-y-8">
      {/* Overview Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-gray-100 flex justify-between items-end">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
            >
              <ArrowLeft size={28} weight="bold" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Disbursements</h1>
              <p className="text-gray-500 mt-1">Manage your scholarship funds and withdrawals.</p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

            <div className="bg-white rounded-2xl p-5 border-2 border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <Hourglass size={36} className="text-yellow-500" weight="bold" />
                <span className="text-sm font-bold text-gray-900 uppercase tracking-wide">Pending</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{pendingDisbursements.length}</p>
              <p className="text-xs text-yellow-600 mt-1">Ready to withdraw</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border-2 border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <ArrowsClockwise size={36} className="text-blue-600" weight="bold" />
                <span className="text-sm font-bold text-gray-900 uppercase tracking-wide">Processing</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{processingDisbursements.length}</p>
              <p className="text-xs text-blue-600/80 mt-1">Being transferred</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border-2 border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <CheckCircle size={40} className="text-green-600" weight="bold" />
                <span className="text-sm font-bold text-gray-900 uppercase tracking-wide">Total Received</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">₱{totalReceived.toLocaleString()}</p>
              <p className="text-xs text-green-600/80 mt-1">{completedDisbursements.length} completed</p>
            </div>

          </div>
        </div>
      </div>

      {/* Merged Accounts and Disbursements Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mt-6">
        <div className="flex flex-col">

          {/* Payment Accounts Section */}
          <div className="flex flex-col">
            <div className="px-6 sm:px-8 py-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bank size={24} className="text-accent" weight="fill" />
                <h2 className="text-lg font-bold text-gray-900">My Payment Accounts</h2>
                <span className="text-xs bg-gray-100 text-gray-600 font-medium px-2 py-0.5 rounded-full">{savedAccounts.length}</span>
              </div>
              {!showRegisterForm && accountToRemove === null && (
                <button
                  onClick={() => setShowRegisterForm(true)}
                  disabled={savedAccounts.length >= 4}
                  className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${savedAccounts.length >= 4
                      ? 'text-gray-400 bg-gray-50 cursor-not-allowed'
                      : 'text-accent hover:text-accent-hover hover:bg-accent/5'
                    }`}
                >
                  <Plus size={16} weight="bold" /> Add Account
                </button>
              )}
            </div>

            {/* Remove Confirmation */}
            {accountToRemove !== null && (
              <div className="p-6 sm:p-8">
                <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-6">
                  <h3 className="text-xl font-bold text-red-800 mb-2">Remove Payment Account</h3>
                  <p className="text-base text-red-900 mb-6 font-medium">
                    Are you sure you want to remove the <strong className="text-red-950 font-black">{savedAccounts[accountToRemove]?.paymentMethod}</strong> account
                    (<strong className="text-red-950 font-black">{savedAccounts[accountToRemove]?.accountName}</strong> — {savedAccounts[accountToRemove]?.accountNumber})?
                  </p>
                  <div className="mb-6">
                    <label className="block text-sm font-bold text-red-900 mb-1.5">Verification Code (Demo)</label>
                    <input
                      type="text"
                      className="w-full max-w-xs px-4 py-2.5 border-2 border-red-300 bg-white text-gray-900 rounded-xl focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/20 font-medium transition-all"
                      value={removeVerificationCode}
                      onChange={(e) => setRemoveVerificationCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => { setAccountToRemove(null); setRemoveVerificationCode(''); }}
                      className="px-6 py-2.5 text-gray-800 bg-white border-2 border-gray-300 font-bold rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-colors shadow-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmRemoveAccount}
                      disabled={removeVerificationCode.length !== 6}
                      className="px-6 py-2.5 bg-red-700 text-white font-bold rounded-xl hover:bg-red-800 transition-colors disabled:bg-gray-400 disabled:text-white shadow-sm"
                    >
                      Confirm Remove
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Register New Account Form */}
            {showRegisterForm && accountToRemove === null && (
              <div className="p-6 sm:p-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-7 border border-gray-200 shadow-sm rounded-2xl p-6 sm:p-8 bg-gray-50/30">
                    <form onSubmit={handleRegisterAccount} className="space-y-5">
                      <h3 className="text-lg font-bold text-gray-900">Register {newPaymentMethod} Account</h3>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                        <input
                          type="text"
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                          value={newAccountName}
                          onChange={(e) => setNewAccountName(e.target.value.replace(/[^a-zA-Z\s.\-']/g, ''))}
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
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 outline-none"
                          value={newAccountNumber}
                          onChange={(e) => setNewAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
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
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 transition-shadow"
                          value={registerVerificationCode}
                          onChange={(e) => setRegisterVerificationCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="Enter 6-digit code"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          required
                        />
                      </div>
                      <div className="flex gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => { setShowRegisterForm(false); setRegisterVerificationCode(''); setNewAccountName(''); setNewAccountNumber(''); }}
                          className="px-6 py-2.5 border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={registerVerificationCode.length !== 6 || !newAccountName || !newAccountNumber}
                          className="px-6 py-2.5 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed shadow-sm"
                        >
                          Save Account
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Payment Method Cards */}
                  <div className="lg:col-span-5">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Select Payment Method</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {['GCash', 'Maya', 'BDO', 'BPI'].map((method) => {
                        const isSelected = newPaymentMethod === method;
                        return (
                          <div
                            key={method}
                            onClick={() => setNewPaymentMethod(method)}
                            className={`relative p-4 rounded-xl flex flex-col items-center justify-center gap-3 transition-all duration-200 cursor-pointer border-2 aspect-[4/3] ${isSelected ? 'border-accent bg-accent/5 ring-4 ring-accent/10' : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                              }`}
                          >
                            {isSelected && (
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
                              className={`object-contain drop-shadow-sm ${method === 'GCash' ? 'w-12 h-12' :
                                  method === 'BDO' ? 'w-[60px] h-14' :
                                    method === 'BPI' ? 'w-[110px] h-14 scale-125' :
                                      'w-[80px] h-14'
                                }`}
                            />
                            <span className={`font-bold tracking-wide ${isSelected ? 'text-accent' : 'text-gray-700'}`}>{method}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Saved Accounts List */}
            {!showRegisterForm && accountToRemove === null && (
              <div className="p-6 sm:p-8">
                {savedAccounts.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Bank size={28} />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No accounts registered</h3>
                    <p className="text-gray-500 text-sm mb-4">Add a payment account to start withdrawing your funds.</p>
                    <button
                      onClick={() => setShowRegisterForm(true)}
                      className="px-5 py-2 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors shadow-sm"
                    >
                      Register Account
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {savedAccounts.map((account, idx) => {
                      const isDefault = defaultAccountIdx === idx;
                      return (
                        <div
                          key={account.id || idx}
                          onClick={() => {
                            if (defaultAccountIdx !== idx) {
                              setConfirmDefaultModal({ isOpen: true, accountIdx: idx });
                            }
                          }}
                          className={`relative overflow-hidden p-4 rounded-xl border-2 shadow-sm transition-all duration-300 cursor-pointer hover:opacity-95 ${isDefault ? 'ring-2 ring-black ring-offset-2 ring-offset-white border-transparent' : 'border-transparent'
                            } ${account.paymentMethod === 'GCash' ? 'bg-[#007DFE] text-white' :
                              account.paymentMethod === 'Maya' ? 'bg-[#112432] text-white' :
                                account.paymentMethod === 'BDO' ? 'bg-[#043673] text-white' :
                                  account.paymentMethod === 'BPI' ? 'bg-[#B11116] text-white' : ''
                            }`}
                        >
                          <div className="flex items-center justify-between relative z-10">
                            <div className="flex items-center gap-4">
                              <img
                                src={
                                  account.paymentMethod === 'GCash' ? '/logos/gcash.png' :
                                    account.paymentMethod === 'Maya' ? '/logos/maya.png' :
                                      account.paymentMethod === 'BDO' ? '/logos/bdo.png' :
                                        account.paymentMethod === 'BPI' ? '/logos/bpi.png' : ''
                                }
                                alt={`${account.paymentMethod} logo`}
                                className="w-12 h-12 object-contain bg-white rounded-full p-1 shadow-sm"
                              />
                              <div>
                                <div className="flex items-center gap-2 mb-0.5">
                                  <p className="font-bold text-lg tracking-wide">{account.paymentMethod}</p>
                                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-sm bg-white/20 text-white`}>
                                    <ShieldCheck weight="fill" size={12} /> Verified
                                  </span>
                                  {isDefault && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-sm bg-black text-white ml-1">
                                      <Check weight="bold" size={12} /> Default
                                    </span>
                                  )}
                                </div>
                                <p className={`text-sm tracking-wider font-semibold uppercase text-white`}>{account.accountName} · <span className={`font-bold tracking-widest text-white`}>{account.accountNumber}</span></p>
                              </div>
                            </div>
                            <button
                              onClick={(e) => { e.stopPropagation(); setAccountToRemove(idx); }}
                              className={`flex items-center gap-1.5 text-sm font-semibold px-3.5 py-2 rounded-xl transition-all shadow-sm text-white bg-white/10 hover:bg-white/20 hover:shadow-md`}
                            >
                              <Trash size={16} weight="bold" /> Remove
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Disbursements List Section */}
          <div className="flex flex-col">
            <div className="px-6 sm:px-8 py-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wallet size={24} className="text-accent" weight="fill" />
                <h2 className="text-lg font-bold text-gray-900">Available Funds</h2>
                <span className="text-xs bg-gray-100 text-gray-600 font-medium px-2 py-0.5 rounded-full">{disbursements.length}</span>
              </div>
            </div>

            {disbursements.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-accent/5 text-accent rounded-full flex items-center justify-center mx-auto mb-4">
                  <CurrencyCircleDollar className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No funds available</h3>
                <p className="text-gray-500">You don't have any pending or released disbursements yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-white border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Scholarship</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {disbursements.map(disb => (
                      <tr key={disb.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-gray-900">{disb.scholarship.name}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-bold text-gray-900">₱{disb.amount.toLocaleString()}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${disb.disbursementStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                              disb.disbursementStatus === 'PROCESSING' ? 'bg-blue-100 text-blue-800' :
                                disb.disbursementStatus === 'RELEASED' ? 'bg-green-100 text-green-800' :
                                  'bg-gray-100 text-gray-800'
                            }`}>
                            {disb.disbursementStatus === 'PENDING' && <Hourglass weight="bold" size={14} />}
                            {disb.disbursementStatus === 'PROCESSING' && <ArrowsClockwise weight="bold" size={14} />}
                            {disb.disbursementStatus === 'RELEASED' && <CheckCircle weight="bold" size={14} />}
                            {disb.disbursementStatus === 'PENDING' ? 'Withdraw' :
                              disb.disbursementStatus === 'PROCESSING' ? 'Processing' :
                                disb.disbursementStatus === 'RELEASED' ? 'Completed' : disb.disbursementStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {disb.disbursementStatus === 'PENDING' && (
                            <button
                              onClick={() => {
                                if (savedAccounts.length === 0) {
                                  showAlert('Please register a payment account first.');
                                  return;
                                }
                                setWithdrawModal({ isOpen: true, disbId: disb.id, amount: disb.amount, scholarshipName: disb.scholarship.name });
                                const defaultAcc = savedAccounts[defaultAccountIdx] || savedAccounts[0];
                                setSelectedWithdrawAccount(defaultAcc.id.toString());
                              }}
                              disabled={processing || savedAccounts.length === 0}
                              className="px-5 py-2 bg-accent text-white text-sm font-medium rounded-xl hover:bg-accent-hover transition-colors shadow-sm disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed disabled:cursor-not-allowed"
                            >
                              Withdraw
                            </button>
                          )}
                          {disb.disbursementStatus === 'PROCESSING' && (
                            <span className="text-sm font-medium text-blue-600">Transferring...</span>
                          )}
                          {disb.disbursementStatus === 'RELEASED' && (
                            <span className="text-sm font-medium text-green-600 flex items-center gap-1 justify-center">
                              <CheckCircle weight="bold" size={16} /> Done
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Withdraw Modal — Select Account */}
      {withdrawModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <CurrencyCircleDollar className="text-accent" weight="fill" /> Withdraw Funds
              </h3>
              <button onClick={() => { setWithdrawModal({ isOpen: false, disbId: null, amount: 0, scholarshipName: '' }); setSelectedWithdrawAccount(''); }} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <p className="text-sm font-bold text-gray-500 mb-1 uppercase tracking-wider">Withdrawing from</p>
                <p className="text-2xl font-bold text-gray-900">{withdrawModal.scholarshipName}</p>
                <p className="text-3xl font-black text-accent mt-1">₱{withdrawModal.amount.toLocaleString()}</p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">Receiving Payment Account</label>
                <div className="space-y-3">
                  {(() => {
                    const account = savedAccounts[defaultAccountIdx] || savedAccounts[0];
                    if (!account) return null;
                    return (
                      <div
                        className={`p-3.5 rounded-xl relative overflow-hidden transition-all duration-300 shadow-sm border-2 border-black ${account.paymentMethod === 'GCash' ? 'bg-[#007DFE] text-[#0A2757]' :
                            account.paymentMethod === 'Maya' ? 'bg-[#112432] text-white' :
                              account.paymentMethod === 'BDO' ? 'bg-[#043673] text-white' :
                                account.paymentMethod === 'BPI' ? 'bg-[#B11116] text-white' : ''
                          }`}
                      >
                        <div className="flex items-center justify-between relative z-10">
                          <div className="flex items-center gap-4">
                            <img
                              src={
                                account.paymentMethod === 'GCash' ? '/logos/gcash.png' :
                                  account.paymentMethod === 'Maya' ? '/logos/maya.png' :
                                    account.paymentMethod === 'BDO' ? '/logos/bdo.png' :
                                      account.paymentMethod === 'BPI' ? '/logos/bpi.png' : ''
                              }
                              alt={`${account.paymentMethod} logo`}
                              className="w-10 h-10 object-contain bg-white rounded-full p-1 shadow-sm"
                            />
                            <div>
                              <p className="font-bold text-lg tracking-wide">{account.paymentMethod}</p>
                              <p className={`text-xs tracking-wider font-semibold uppercase mt-0.5 ${account.paymentMethod === 'GCash' ? 'text-[#0A2757]' : 'text-white'}`}>{account.accountName} · <span className={`font-bold tracking-widest ${account.paymentMethod === 'GCash' ? 'text-[#0A2757]' : 'text-white'}`}>{account.accountNumber}</span></p>
                            </div>
                          </div>
                          <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-sm">
                            <Check size={14} weight="bold" className={
                              account.paymentMethod === 'GCash' ? 'text-[#007DFE]' :
                                account.paymentMethod === 'Maya' ? 'text-[#112432]' :
                                  account.paymentMethod === 'BDO' ? 'text-[#043673]' :
                                    account.paymentMethod === 'BPI' ? 'text-[#B11116]' : ''
                            } />
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Verification Code (Demo)</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 transition-shadow bg-gray-50"
                  value={withdrawVerificationCode}
                  onChange={(e) => setWithdrawVerificationCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit code"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setWithdrawModal({ isOpen: false, disbId: null, amount: 0, scholarshipName: '' }); setSelectedWithdrawAccount(''); setWithdrawVerificationCode(''); }}
                  className="flex-1 py-2.5 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleWithdraw}
                  disabled={!selectedWithdrawAccount || processing || withdrawVerificationCode.length !== 6}
                  className="flex-1 py-2.5 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed shadow-sm"
                >
                  {processing ? 'Withdrawing...' : 'Confirm Withdraw'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Alert Modal */}
      {modalState.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900">Notice</h3>
                <button onClick={() => setModalState({ ...modalState, isOpen: false })} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X size={20} />
                </button>
              </div>
              <p className="text-gray-600 mb-8">{modalState.message}</p>
              <div className="flex justify-end">
                <button
                  onClick={() => setModalState({ ...modalState, isOpen: false })}
                  className="px-5 py-2 rounded-xl bg-accent text-white font-medium hover:bg-accent-hover transition-colors shadow-sm"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Default Modal */}
      {confirmDefaultModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Change Default Account</h3>
              <button onClick={() => setConfirmDefaultModal({ isOpen: false, accountIdx: null })} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-6">
                Are you sure you want to set <strong className="text-gray-900">{savedAccounts[confirmDefaultModal.accountIdx]?.paymentMethod}</strong> as your default receiving account?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDefaultModal({ isOpen: false, accountIdx: null })}
                  className="flex-1 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmSetDefault}
                  className="flex-1 py-2 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors shadow-sm"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Disbursements;
