import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import client from '../../api/client';
import { WarningCircleIcon as WarningCircle, EyeSlashIcon as EyeSlash, EyeIcon as Eye, CaretDownIcon as CaretDown, CheckCircleIcon as CheckCircle } from '@phosphor-icons/react';

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resendStatus, setResendStatus] = useState('');
  const [resendMessage, setResendMessage] = useState('');
  const navigate = useNavigate();
  const { register, login } = useAuth();

  const handleAutoLogin = async () => {
    setIsLoading(true);
    setError('');
    setResendStatus('');
    try {
      const user = await login(formData.email, formData.password);
      if (user.role === 'SUPER_ADMIN') navigate('/superadmin/dashboard');
      else if (user.role === 'APPLICANT') navigate('/applicant/dashboard');
      else if (user.role === 'REVIEWER') navigate('/reviewer/dashboard');
      else if (user.role === 'ADMIN') navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login. Please ensure you have clicked the verification link.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setResendStatus('loading');
    setResendMessage('');
    try {
      const res = await client.post('/auth/resend-verification', { email: formData.email });
      setResendStatus('success');
      setResendMessage(res.data?.message || 'Verification email resent successfully!');
    } catch (err) {
      setResendStatus('error');
      setResendMessage(err.response?.data?.message || 'Failed to resend email');
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        role: 'APPLICANT'
      });
      
      setIsSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl shadow-accent/5 p-8 border border-gray-100">
        
        {isSuccess ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Check Your Email</h2>
            <p className="text-gray-600 mb-6">
              We've sent a verification link to <span className="font-semibold text-gray-900">{formData.email}</span>. 
              Please click the link to verify your account before logging in.
            </p>
            
            {error && (
              <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start gap-3 text-left">
                <WarningCircle className="w-5 h-5 shrink-0 mt-0.5" />
                {error}
              </div>
            )}
            
            <button 
              onClick={handleAutoLogin} 
              disabled={isLoading}
              className="inline-block px-6 py-3 bg-accent hover:bg-accent-hover text-white rounded-xl font-medium transition-colors disabled:opacity-70"
            >
              {isLoading ? 'Logging in...' : 'I have verified my email'}
            </button>
            
            <div className="mt-8 pt-6 border-t border-gray-100">
              <p className="text-sm text-gray-500 mb-3">Didn't receive the email?</p>
              
              {resendStatus === 'success' && (
                <div className="mb-4 p-3 bg-green-50 text-green-700 text-sm rounded-xl border border-green-100 flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5 shrink-0" />
                  {resendMessage}
                </div>
              )}
              
              {resendStatus === 'error' && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-center justify-center gap-2">
                  <WarningCircle className="w-5 h-5 shrink-0" />
                  {resendMessage}
                </div>
              )}

              <button 
                onClick={handleResendEmail}
                disabled={resendStatus === 'loading'}
                className="text-sm text-accent hover:underline font-medium disabled:opacity-50 disabled:no-underline"
              >
                {resendStatus === 'loading' ? 'Sending...' : 'Click here to resend it'}
              </button>
            </div>
            
            <div className="mt-6">
              <Link to="/login" className="text-xs text-gray-400 hover:text-gray-600 hover:underline">
                Go to Login Page Instead
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900">Create an Account</h2>
              <p className="text-gray-500 mt-2 text-sm">Apply for scholarships and track your progress.</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start gap-3">
                <WarningCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="text-left">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-gray-700">Email Address</label>
                  {error && error.includes('not verified') && formData.email && (
                    <button
                      type="button"
                      onClick={handleResendEmail}
                      disabled={resendStatus === 'loading'}
                      className="text-xs text-accent hover:underline font-bold disabled:opacity-50 transition-opacity"
                    >
                      {resendStatus === 'loading' ? 'Sending...' : 'Resend Verification Email?'}
                    </button>
                  )}
                </div>
                {resendStatus === 'success' && !isSuccess && (
                  <div className="mb-2 p-2 bg-green-50 text-green-700 text-xs rounded-lg flex items-center gap-2 border border-green-100">
                    <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                    {resendMessage}
                  </div>
                )}
                {resendStatus === 'error' && !isSuccess && (
                  <div className="mb-2 text-red-700 text-xs flex items-center gap-2 font-bold">
                    <WarningCircle className="w-3.5 h-3.5 shrink-0" />
                    {resendMessage}
                  </div>
                )}
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/20 outline-none transition-all pr-12"
                    required
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    {showPassword ? (
                      <EyeSlash className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-3 rounded-xl text-white font-medium shadow-md transition-all mt-2 ${
                  isLoading 
                    ? 'bg-accent/50 cursor-not-allowed shadow-none' 
                    : 'bg-accent hover:bg-accent-hover hover:shadow-accent/20 active:scale-[0.98]'
                }`}
              >
                {isLoading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <p className="text-center mt-8 text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="text-accent font-semibold hover:text-accent-hover">
                Sign In
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default Register;
