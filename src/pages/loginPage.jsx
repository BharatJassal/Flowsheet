import React, { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, Chrome, Music} from 'lucide-react';
import { signUpWithEmail, signInWithEmail, signInWithGoogle } from '../supabase/auth';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleGoogleLogin = async () => {
    setIsLoading(true);
        try {
            const { url } = await signInWithGoogle();
            window.location.href = url;
        } catch (err) {
            console.error('❌ Google login failed:', err.message);
            setErrors({ google: 'Google login failed. Please try again.' });
        } finally {
            setIsLoading(false);
        }
     };


  const handleEmailLogin = async () => {
    setIsLoading(true);
    setErrors({});

    const newErrors = {};
    if (!email) newErrors.email = 'Email is required';
    if (!password) newErrors.password = 'Password is required';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setIsLoading(false);
      return;
    }

    try {
      const userCredential = await signInWithEmail(email, password);
      navigate('/home');
    } catch (err) {
      setErrors({ general: 'Login failed. Please check your credentials.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async () => {
    setIsLoading(true);
    setErrors({});
    if (!email) setErrors(prev => ({ ...prev, email: 'Email is required' }));
    if (!password) setErrors(prev => ({ ...prev, password: 'Password is required' }));
    if (email && password) {
      try {
        await signUpWithEmail(email, password);
        alert('Account created successfully! Please log in.');
      } catch (err) {
        setErrors({ general: err.message || 'Failed to create account' });
      } finally {
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1530273883449-aae8b023c196?fm=jpg&q=60&w=3000&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8Ymx1ZSUyMG1vdW50YWlufGVufDB8fDB8fHww')`
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/60 via-slate-900/50 to-indigo-950/60" />
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-800/15 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-700/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-slate-700/8 rounded-full blur-3xl animate-pulse" style={{animationDelay: '4s'}}></div>
      </div>
      <div className="absolute inset-0 bg-black/50" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 text-blue-400/40 animate-bounce drop-shadow-[0_0_8px_rgba(59,130,246,0.3)]" style={{animationDelay: '0s', animationDuration: '3s'}}>
          <Music className="w-8 h-8" />
        </div>
        <div className="absolute top-40 right-20 text-indigo-400/35 animate-bounce drop-shadow-[0_0_6px_rgba(99,102,241,0.25)]" style={{animationDelay: '1s', animationDuration: '4s'}}>
          <Music className="w-6 h-6" />
        </div>
        <div className="absolute bottom-32 left-16 text-slate-400/40 animate-bounce drop-shadow-[0_0_10px_rgba(148,163,184,0.3)]" style={{animationDelay: '2s', animationDuration: '3.5s'}}>
          <Music className="w-10 h-10" />
        </div>
        <div className="absolute bottom-20 right-10 text-blue-500/35 animate-bounce drop-shadow-[0_0_8px_rgba(59,130,246,0.25)]" style={{animationDelay: '0.5s', animationDuration: '2.5s'}}>
          <Music className="w-7 h-7" />
        </div>
      </div>

      {/* Login */}
      <div className="relative w-full max-w-md z-10">
        <div className="bg-black/50 backdrop-blur-2xl rounded-3xl p-8 shadow-2xl border border-slate-600/40 hover:border-slate-500/50 transition-all duration-300 shadow-slate-900/20">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Music className="w-10 h-10 text-blue-400 mr-3 drop-shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
              <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-slate-300 to-indigo-400 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                FlowSheet
              </h2>
            </div>
            <p className="text-gray-300 text-sm">Your musical journey starts here</p>
          </div>

          {/* Error */}
          {errors.general && (
            <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 mb-6 backdrop-blur-sm">
              <p className="text-red-200 text-sm">{errors.general}</p>
            </div>
          )}
          <div className="space-y-6 mb-6">
            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-200 flex items-center">
                <Mail className="w-4 h-4 mr-2 text-blue-400" />
                Email
              </label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-400 transition-colors" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-white/5 border border-slate-600/40 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500/40 transition-all duration-200 hover:bg-white/10 hover:border-slate-500/50"
                  placeholder="Enter your email"
                />
              </div>
              {errors.email && <p className="text-red-400 text-sm flex items-center"><span className="w-1 h-1 bg-red-400 rounded-full mr-2"></span>{errors.email}</p>}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-200 flex items-center">
                <Lock className="w-4 h-4 mr-2 text-blue-400" />
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-400 transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-white/5 border border-slate-600/40 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500/40 transition-all duration-200 hover:bg-white/10 hover:border-slate-500/50"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-blue-400 transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-sm flex items-center"><span className="w-1 h-1 bg-red-400 rounded-full mr-2"></span>{errors.password}</p>}
            </div>

            {/* Login Button */}
            <button
              onClick={handleEmailLogin}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-slate-700 via-blue-800 to-indigo-800 text-white py-3 rounded-xl font-semibold hover:from-slate-600 hover:via-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:ring-offset-2 focus:ring-offset-transparent transition-all duration-300 transform hover:scale-[1.02] hover:shadow-lg hover:shadow-blue-900/25 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none relative overflow-hidden group shadow-slate-900/30"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-slate-600 via-blue-700 to-indigo-700 opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Signing in...</span>
                </div>
              ) : (
                <span className="relative z-10">Sign In</span>
              )}
            </button>
          </div>
          <div className="relative flex items-center justify-center mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-600/50"></div>
            </div>
          </div>

          {/* Google Login */}
          <button
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full bg-white/10 hover:bg-white/20 border border-gray-600/50 hover:border-gray-500/70 text-white py-3 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2 focus:ring-offset-transparent transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center space-x-3 group"
          >
            <Chrome className="w-5 h-5 group-hover:text-blue-400 transition-colors" />
            <span>Continue with Google</span>
          </button>

          {errors.google && (
            <div className="mt-4 bg-red-500/20 border border-red-500/50 rounded-xl p-3 backdrop-blur-sm">
              <p className="text-red-200 text-sm">{errors.google}</p>
            </div>
          )}
          <div className="mt-8 text-center space-y-3">
            <p className="text-gray-300 text-sm">
              Don't have an account?{' '}
              <button 
                onClick={handleSignUp} 
                className="text-blue-400 hover:text-blue-300 font-semibold transition-colors hover:underline"
              >
                Sign up
              </button>
            </p>
          </div>
        </div>
        
        <div className="absolute -top-4 -left-4 w-3 h-3 bg-blue-500/30 rounded-full animate-ping drop-shadow-[0_0_4px_rgba(59,130,246,0.4)]"></div>
        <div className="absolute -bottom-4 -right-4 w-2 h-2 bg-indigo-500/30 rounded-full animate-ping drop-shadow-[0_0_3px_rgba(99,102,241,0.4)]" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/2 -left-6 w-1 h-1 bg-slate-400/40 rounded-full animate-pulse drop-shadow-[0_0_2px_rgba(148,163,184,0.3)]"></div>
      </div>
    </div>
  );
}