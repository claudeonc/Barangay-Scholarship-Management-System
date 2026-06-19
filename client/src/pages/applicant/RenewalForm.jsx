import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react';
import { useToast } from '../../context/ToastContext';

const RenewalForm = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [formData, setFormData] = useState({
    academicYear: '2026-2027',
    currentGpa: '',
    transcript: null,
    reasonForRenewal: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Placeholder submit logic
    addToast('Renewal application submitted successfully!', 'success');
    navigate('/applicant/dashboard');
  };

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded-lg shadow-md mt-10">
      <div className="flex items-center gap-4 mb-6">
        <button 
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-10 h-10 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={24} weight="bold" />
        </button>
        <h2 className="text-2xl font-bold text-gray-800">Scholarship Renewal Application</h2>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700">Academic Year</label>
          <input 
            type="text" 
            name="academicYear"
            value={formData.academicYear}
            disabled
            className="mt-1 block w-full rounded-md border-gray-300 bg-gray-100 shadow-sm px-4 py-2 text-gray-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Current GPA</label>
          <input 
            type="number" 
            step="0.01"
            min="1.00"
            max="5.00"
            name="currentGpa"
            value={formData.currentGpa}
            onChange={handleChange}
            onKeyDown={(e) => { if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault(); }}
            required
            className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 focus:ring-accent/50 focus:border-accent/50"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Upload Latest Transcript</label>
          <input 
            type="file" 
            name="transcript"
            accept=".pdf,.doc,.docx"
            required
            className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-accent/5 file:text-text-primary hover:file:bg-accent/10"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Statement of Continued Need (Optional)</label>
          <textarea 
            name="reasonForRenewal"
            value={formData.reasonForRenewal}
            onChange={handleChange}
            rows="4"
            maxLength="1000"
            className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 focus:ring-accent/50 focus:border-accent/50"
          ></textarea>
        </div>

        <div className="flex justify-end space-x-3">
          <button 
            type="button" 
            onClick={() => navigate(-1)}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </button>
          <button 
            type="submit"
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-accent hover:bg-accent-hover"
          >
            Submit Renewal
          </button>
        </div>
      </form>
    </div>
  );
};

export default RenewalForm;
