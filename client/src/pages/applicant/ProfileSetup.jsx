import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import client from '../../api/client';
import { ArrowLeftIcon as ArrowLeft, CaretDownIcon as CaretDown } from '@phosphor-icons/react';
import { PROGRAM_LIST } from '../../constants/programs';
import { INCOME_RANGES } from '../../constants/income';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

const maxBirthDate = new Date();
maxBirthDate.setFullYear(maxBirthDate.getFullYear() - 10);
const maxDateString = maxBirthDate.toISOString().split('T')[0];

const SearchableSelect = ({ options, value, onChange, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => opt.toLowerCase().includes(search.toLowerCase()));

  return (
    <div ref={wrapperRef} className="relative w-full">
       <div className="relative">
         <input 
           type="text" 
           className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none pr-10" 
           placeholder={placeholder}
           value={isOpen ? search : value}
           onChange={(e) => { setSearch(e.target.value); setIsOpen(true); }}
           onFocus={() => { setIsOpen(true); setSearch(''); }}
         />
         <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
           <CaretDown weight="bold" />
         </div>
       </div>
       {isOpen && (
         <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
            {filteredOptions.map((opt, idx) => (
              <li 
                key={idx} 
                className="px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm text-gray-700"
                onClick={() => { onChange(opt); setIsOpen(false); setSearch(''); }}
              >
                {opt}
              </li>
            ))}
            {filteredOptions.length === 0 && (
              <li className="px-4 py-2 text-sm text-gray-500 italic">No matches found</li>
            )}
            <li 
              className="px-4 py-2 hover:bg-gray-50 cursor-pointer font-semibold text-accent text-sm border-t"
              onClick={() => { onChange('Other'); setIsOpen(false); setSearch(''); }}
            >
              Other (Please specify)
            </li>
         </ul>
       )}
    </div>
  );
};

const ProfileSetup = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { addToast } = useToast();
  const { showConfirm } = useConfirm();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [isOtherCourse, setIsOtherCourse] = useState(false);
  const [uploading, setUploading] = useState(false);
  const requiredDocs = ['BIRTH_CERTIFICATE', 'REPORT_CARD', 'INCOME_TAX_RETURN', 'RESIDENCY_CERTIFICATE'];
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', middleName: '', birthDate: '', gender: 'Male',
    contactNumber: '', address: '', purok: '',
    monthlyIncome: '', numberOfSiblings: '', parentStatus: 'Both', guardianName: '', guardianContact: '',
    currentSchool: '', yearLevel: '', course: '', gwa: ''
  });
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await client.get('/profile/me');
        if (res.data) {
          // Format date to YYYY-MM-DD for input
          if (res.data.birthDate) {
            res.data.birthDate = res.data.birthDate.split('T')[0];
          }
          if (res.data.gwa) {
            res.data.gwa = parseFloat(res.data.gwa).toFixed(2);
          }
          if (res.data.monthlyIncome) {
            res.data.monthlyIncome = res.data.monthlyIncome.toString();
          }
          setFormData(res.data);
          setInitialData(res.data);
          
          if (res.data.course && !PROGRAM_LIST.includes(res.data.course)) {
            setIsOtherCourse(true);
          }
        }
      } catch (err) {
        // 404 means no profile yet, which is fine
        console.log("No profile found, create new one.");
      } finally {
        setFetching(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    let { name, value } = e.target;
    
    // Prevent numbers in name-related fields
    if (['firstName', 'lastName'].includes(name)) {
      value = value.replace(/[0-9]/g, '');
    }

    // Prevent irrelevant symbols in address and purok
    if (['address', 'purok'].includes(name)) {
      value = value.replace(/[^a-zA-Z0-9\s.,#ñÑ-]/g, '');
    }
    
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await client.post('/profile', formData);
      navigate(state?.returnTo || '/applicant/dashboard');
    } catch (err) {
      console.error(err);
      addToast('Failed to save profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      addToast('File size exceeds the 5MB limit.', 'error');
      return;
    }
    if (file.type !== 'application/pdf') {
      addToast('Only PDF files are allowed.', 'error');
      return;
    }

    if (!initialData) {
      addToast('Please save your profile information first before uploading documents.', 'warning');
      return;
    }

    const uploadFormData = new FormData();
    uploadFormData.append('file', file);
    uploadFormData.append('type', type);

    setUploading(true);
    try {
      await client.post(`/profile/documents`, uploadFormData);
      // Refresh profile data to see new document
      const res = await client.get('/profile/me');
      setFormData(prev => ({ ...prev, documents: res.data.documents }));
      setInitialData(res.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleReset = async () => {
    const confirmed = await showConfirm("Are you sure you want to discard unsaved changes?");
    if (confirmed) {
      if (initialData) {
        setFormData(initialData);
        if (initialData.course && !PROGRAM_LIST.includes(initialData.course)) {
          setIsOtherCourse(true);
        } else {
          setIsOtherCourse(false);
        }
      } else {
        setFormData({
          firstName: '', lastName: '', middleName: '', birthDate: '', gender: 'Male',
          contactNumber: '', address: '', purok: '',
          monthlyIncome: '', numberOfSiblings: '', parentStatus: 'Both', guardianName: '', guardianContact: '',
          currentSchool: '', yearLevel: '', course: '', gwa: ''
        });
        setIsOtherCourse(false);
      }
    }
  };

  if (fetching) return <LoadingSpinner text="Loading profile..." />;

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-8 flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profile Setup</h1>
          <p className="text-gray-500 mt-2">Complete your applicant profile to verify your eligibility for scholarships.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Personal Information */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">Personal Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
              <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} maxLength="100" required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
              <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} maxLength="100" required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Birth Date *</label>
              <input type="date" name="birthDate" value={formData.birthDate} onChange={handleChange} max={maxDateString} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sex *</label>
              <div className="relative">
                <select name="gender" value={formData.gender} onChange={handleChange} className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none appearance-none pr-10">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <CaretDown weight="bold" />
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">House No. / Street *</label>
                <span className={`text-xs ${formData.address.length > 255 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                  {formData.address.length}/255
                </span>
              </div>
              <input type="text" name="address" value={formData.address} onChange={handleChange} maxLength="255" required className={`w-full px-4 py-2 rounded-xl border ${formData.address.length > 255 ? 'border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-accent/50'} outline-none`} />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">Purok / Zone *</label>
                <span className={`text-xs ${formData.purok.length > 100 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                  {formData.purok.length}/100
                </span>
              </div>
              <input type="text" name="purok" value={formData.purok} onChange={handleChange} maxLength="100" required className={`w-full px-4 py-2 rounded-xl border ${formData.purok.length > 100 ? 'border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-accent/50'} outline-none`} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Barangay</label>
              <div className="w-full px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed">
                Barangay 628
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Municipality / Province</label>
              <div className="w-full px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed">
                Santa Mesa, Manila
              </div>
            </div>
          </div>
        </div>

        {/* Financial Information */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">Family & Financial Info</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Household Income (₱) *</label>
              <div className="relative">
                <select name="monthlyIncome" value={formData.monthlyIncome} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none appearance-none pr-10">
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Siblings *</label>
              <input type="number" name="numberOfSiblings" min="0" value={formData.numberOfSiblings} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Parent Status *</label>
              <div className="relative">
                <select name="parentStatus" value={formData.parentStatus} onChange={handleChange} className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none appearance-none pr-10">
                  <option value="Both">Both Parents</option>
                  <option value="Single">Single Parent</option>
                  <option value="Orphan">Orphan</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <CaretDown weight="bold" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Academic Information */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">Academic Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="sm:col-span-2">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">Current School *</label>
                <span className={`text-xs ${formData.currentSchool.length > 255 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                  {formData.currentSchool.length}/255
                </span>
              </div>
              <input type="text" name="currentSchool" value={formData.currentSchool} onChange={handleChange} maxLength="255" required className={`w-full px-4 py-2 rounded-xl border ${formData.currentSchool.length > 255 ? 'border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-accent/50'} outline-none`} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Course/Program</label>
              {!isOtherCourse ? (
                <SearchableSelect 
                  options={PROGRAM_LIST} 
                  value={formData.course} 
                  onChange={(val) => {
                    if (val === 'Other') {
                      setIsOtherCourse(true);
                      setFormData({ ...formData, course: '' });
                    } else {
                      setFormData({ ...formData, course: val });
                    }
                  }} 
                  placeholder="Search and select program..." 
                />
              ) : (
                <div className="relative">
                  <input 
                    type="text" 
                    name="course" 
                    value={formData.course} 
                    onChange={handleChange} 
                    placeholder="Please specify your course/program" 
                    maxLength="255"
                    required 
                    className="w-full px-4 py-2 pr-12 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" 
                  />
                  <button 
                    type="button"
                    onClick={() => {
                      setIsOtherCourse(false);
                      setFormData({ ...formData, course: '' });
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400 hover:text-accent transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year Level *</label>
              <div className="relative">
                <select name="yearLevel" value={formData.yearLevel} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none appearance-none pr-10">
                  <option value="" disabled>Select Year Level</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="5th Year">5th Year</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <CaretDown weight="bold" />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">General Weighted Average (GWA) *</label>
              <div className="relative">
                <select name="gwa" value={formData.gwa} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none appearance-none pr-10">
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

          </div>
        </div>

        {/* Required Documents Section */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-2 border-b pb-4">Required Documents</h2>
          <p className="text-sm text-gray-500 mb-6">Upload these once to quickly apply to any scholarship. PDF format only, max 5MB per file.</p>
          
          {!initialData && (
            <div className="mb-6 p-4 bg-yellow-50 text-yellow-800 rounded-xl text-sm font-medium">
              Please save your profile information first before uploading documents.
            </div>
          )}

          <div className="space-y-4">
            {requiredDocs.map((docType) => {
              const existingDoc = formData.documents?.find(d => d.documentType === docType);
              return (
                <div key={docType} className={`border ${existingDoc ? 'border-green-200 bg-green-50/30' : 'border-gray-200'} rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-colors`}>
                  <div>
                    <h4 className="font-bold text-gray-900">{docType.replace(/_/g, ' ')}</h4>
                    <p className={`text-sm ${existingDoc ? 'text-green-600 font-medium' : 'text-gray-500'}`}>
                      {existingDoc ? '✓ Document uploaded.' : 'Not uploaded yet.'}
                    </p>
                  </div>
                  <div>
                    {existingDoc && (
                      <a href={`${baseUrl}${existingDoc.fileUrl}`} target="_blank" rel="noreferrer" className="inline-flex items-center mr-4 text-sm text-accent font-semibold hover:underline">
                        View File
                      </a>
                    )}
                    <input
                      type="file"
                      id={`file-${docType}`}
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, docType)}
                      disabled={uploading || !initialData}
                      accept=".pdf"
                    />
                    <label
                      htmlFor={`file-${docType}`}
                      className={`cursor-pointer px-4 py-2 rounded-lg text-sm font-medium transition-colors ${uploading || !initialData ? 'bg-gray-100 text-gray-400' : 'bg-accent/5 text-text-primary hover:bg-accent/10'}`}
                    >
                      {existingDoc ? 'Replace File' : 'Upload File'}
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <button
            type="button"
            onClick={handleReset}
            className="w-48 py-3 bg-gray-200 text-gray-800 rounded-xl font-semibold hover:bg-gray-300 transition-colors"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={loading}
            className="w-48 py-3 bg-accent text-white rounded-xl font-semibold shadow-lg hover:bg-accent-hover transition-colors disabled:bg-accent/50"
          >
            {loading ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileSetup;
