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
  const [isShaking, setIsShaking] = useState(false);
  const navigate = useNavigate();
  const { register, login } = useAuth();

  const passwordRequirements = [
    { regex: /.{8,}/, text: 'At least 8 characters' },
    { regex: /[A-Z]/, text: 'Uppercase letter' },
    { regex: /[a-z]/, text: 'Lowercase letter' },
    { regex: /[0-9]/, text: 'Number' },
    { regex: /[^A-Za-z0-9]/, text: 'Special character' }
  ];

  const isPasswordValid = passwordRequirements.every(req => req.regex.test(formData.password));
  const metRequirementsCount = passwordRequirements.filter(req => req.regex.test(formData.password)).length;

  const getPasswordColorClass = () => {
    if (isPasswordValid) return 'text-green-600';
    if (metRequirementsCount >= 3) return 'text-yellow-600';
    return 'text-red-500';
  };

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
    let { name, value } = e.target;
    if (['firstName', 'lastName'].includes(name)) {
      value = value.replace(/[^a-zA-Z\s.\-']/g, '');
    }
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isPasswordValid) {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 400);
      setError('Please ensure your password meets all requirements.');
      return;
    }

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
      const errorMessage = err.response?.data?.message || 'Failed to register';
      if (errorMessage.includes('under verification')) {
        setIsSuccess(true);
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl shadow-accent/5 p-8 border border-gray-100">

        {isSuccess ? (
          <div className="text-center py-4 px-4 sm:px-10">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Check Your Email</h2>
            <p className="text-gray-600 mb-8">
              We've sent a verification link to <span className="font-semibold text-gray-900">{formData.email}</span>.
              Please click the link to verify your account before logging in.
            </p>

            {error && (
              <div className="text-red-600 text-sm flex items-center justify-center gap-2 font-medium mb-6 mt-[-16px]">
                <WarningCircle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 mt-2">
              <button
                onClick={handleAutoLogin}
                disabled={isLoading}
                className="w-full px-6 py-3 bg-accent hover:bg-accent-hover text-white rounded-xl font-medium transition-colors disabled:opacity-70"
              >
                {isLoading ? 'Logging in...' : 'I have verified my Account'}
              </button>

              <Link
                to="/login"
                className="w-full px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors text-center"
              >
                Go to Login Page
              </Link>

              <div className="flex flex-col items-center">
                {resendStatus === 'success' && (
                  <div className="mb-3 p-2 bg-green-50 text-green-700 text-xs rounded-lg flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    {resendMessage}
                  </div>
                )}
                {resendStatus === 'error' && (
                  <div className="mb-3 p-2 bg-red-50 text-red-700 text-xs rounded-lg flex items-center gap-1.5">
                    <WarningCircle className="w-4 h-4 shrink-0" />
                    {resendMessage}
                  </div>
                )}
                <button
                  onClick={handleResendEmail}
                  disabled={resendStatus === 'loading'}
                  className="text-sm text-accent hover:underline font-medium disabled:opacity-50"
                >
                  {resendStatus === 'loading' ? 'Sending...' : 'Resend Verification Email?'}
                </button>
              </div>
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
                    maxLength="100"
                    pattern="^[a-zA-Z\s\.\-']+$"
                    title="Only letters, spaces, dots, and dashes are allowed"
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
                    maxLength="100"
                    pattern="^[a-zA-Z\s\.\-']+$"
                    title="Only letters, spaces, dots, and dashes are allowed"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  maxLength="100"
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
                    minLength="8"
                    maxLength="128"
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
                {formData.password && (
                  <div className={`mt-2 text-xs font-medium transition-colors ${getPasswordColorClass()} ${isShaking ? 'animate-shake' : ''}`}>
                    Password must be at least 8 characters, and include an uppercase letter, a lowercase letter, a number, and a special character.
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-3 rounded-xl text-white font-medium shadow-md transition-all mt-2 ${isLoading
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
