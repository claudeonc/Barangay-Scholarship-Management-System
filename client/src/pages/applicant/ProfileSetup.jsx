import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react';

const ProfileSetup = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', middleName: '', birthDate: '', gender: 'Male',
    contactNumber: '', address: '', purok: '',
    monthlyIncome: '', numberOfSiblings: '', parentStatus: 'Both', guardianName: '', guardianContact: '',
    currentSchool: '', yearLevel: '', course: '', gwa: '', schoolYear: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await client.get('/profile/me');
        if (res.data) {
          // Format date to YYYY-MM-DD for input
          if (res.data.birthDate) {
            res.data.birthDate = res.data.birthDate.split('T')[0];
          }
          setFormData(res.data);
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
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await client.post('/profile', formData);
      navigate('/applicant/dashboard');
    } catch (err) {
      console.error(err);
      alert('Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="p-8 text-center">Loading profile...</div>;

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
              <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
              <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Birth Date *</label>
              <input type="date" name="birthDate" value={formData.birthDate} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gender *</label>
              <select name="gender" value={formData.gender} onChange={handleChange} className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">House No. / Street *</label>
              <input type="text" name="address" value={formData.address} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purok / Zone *</label>
              <input type="text" name="purok" value={formData.purok} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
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
              <input type="number" name="monthlyIncome" value={formData.monthlyIncome} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Siblings *</label>
              <input type="number" name="numberOfSiblings" value={formData.numberOfSiblings} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Parent Status *</label>
              <select name="parentStatus" value={formData.parentStatus} onChange={handleChange} className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none">
                <option value="Both">Both Parents</option>
                <option value="Single">Single Parent</option>
                <option value="Orphan">Orphan</option>
              </select>
            </div>
          </div>
        </div>

        {/* Academic Information */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">Academic Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Current School *</label>
              <input type="text" name="currentSchool" value={formData.currentSchool} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year Level *</label>
              <input type="text" name="yearLevel" value={formData.yearLevel} onChange={handleChange} required placeholder="e.g. 1st Year College" className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Course/Program</label>
              <input type="text" name="course" value={formData.course} onChange={handleChange} className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">General Weighted Average (GWA) *</label>
              <input type="number" step="0.01" name="gwa" value={formData.gwa} onChange={handleChange} required className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">School Year *</label>
              <input type="text" name="schoolYear" value={formData.schoolYear} onChange={handleChange} required placeholder="e.g. 2023-2024" className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3 bg-accent text-white rounded-xl font-semibold shadow-lg hover:bg-accent-hover transition-colors disabled:bg-accent/50"
          >
            {loading ? 'Saving Profile...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileSetup;
