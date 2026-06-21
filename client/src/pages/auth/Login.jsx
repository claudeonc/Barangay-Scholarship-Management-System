import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { WarningCircleIcon as WarningCircle, EyeSlashIcon as EyeSlash, EyeIcon as Eye, CircleNotchIcon as CircleNotch } from '@phosphor-icons/react';

const Login = () => {
  const [email, setEmail] = useState(localStorage.getItem('rememberedEmail') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(!!localStorage.getItem('rememberedEmail'));
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }

      const [user] = await Promise.all([
        login(email, password),
        new Promise(resolve => setTimeout(resolve, 1000))
      ]);
      // Route based on role
      if (user.role === 'SUPER_ADMIN') navigate('/superadmin/dashboard');
      else if (user.role === 'APPLICANT') navigate('/applicant/dashboard');
      else if (user.role === 'REVIEWER') navigate('/reviewer/dashboard');
      else if (user.role === 'ADMIN') navigate('/admin/dashboard');
    } catch (err) {
      if (err.response?.status === 429) {
        setError('You have clicked login too many times. Please wait 60 seconds before trying again.');
      } else {
        setError(err.response?.data?.message || 'Failed to login');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-w-[400px] min-h-[calc(100vh-10rem)] items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-accent/5 p-8 border border-gray-100">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Login</h2>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start gap-3">
            <WarningCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span className="text-left">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email or Username</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/20 outline-none transition-all"
              placeholder="you@example.com"
              maxLength="100"
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-gray-700">Password</label>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength="128"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-accent/50 focus:ring-2 focus:ring-accent/20 outline-none transition-all pr-12"
                placeholder="••••••••"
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

            <div className="flex items-center justify-between mt-3 px-1">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-accent focus:ring-accent/20 border-gray-300 rounded transition-all cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 cursor-pointer">
                  Remember me
                </label>
              </div>
              <Link to="/forgot-password" className="text-xs text-accent hover:text-accent-hover font-medium">
                Forgot Password?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-3 rounded-xl text-white font-medium shadow-md transition-all flex items-center justify-center gap-2 ${
              isLoading 
                ? 'bg-accent/50 cursor-not-allowed shadow-none' 
                : 'bg-accent hover:bg-accent-hover hover:shadow-accent/20 active:scale-[0.98]'
            }`}
          >
            {isLoading && <CircleNotch className="w-5 h-5 animate-spin" />}
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center mt-8 text-sm text-gray-600">
          Don't have an account?{' '}
          <Link to="/register" className="text-accent font-semibold hover:text-accent-hover">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
