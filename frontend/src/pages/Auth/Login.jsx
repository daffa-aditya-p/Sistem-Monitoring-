import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  EnvelopeIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

export default function Login() {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    const newErrors = {};
    if (!email) newErrors.email = 'Email is required';
    if (!password) newErrors.password = 'Password is required';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    
    const result = await login(email, password);
    
    if (!result.success) {
      setErrors({ submit: result.error });
    }
    
    setIsLoading(false);
  };

  const fillDemoCredentials = (type) => {
    if (type === 'admin') {
      setEmail('daffaaditya@daffadev.my.id');
      setPassword('daffajago123');
    } else {
      setEmail('demo@daffadev.my.id');
      setPassword('demo123');
    }
    setErrors({});
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 
                      relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* Logo */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-xl 
                              flex items-center justify-center">
                <span className="text-3xl font-bold text-white">D</span>
              </div>
              <span className="text-3xl font-bold text-white">DaffaHub</span>
            </div>

            <h1 className="text-4xl xl:text-5xl font-bold text-white mb-6 leading-tight">
              Modern Web<br />Management Dashboard
            </h1>
            
            <p className="text-lg text-primary-100 mb-8 max-w-md">
              Manage your notes, projects, and clients in one beautiful, 
              intuitive platform designed for productivity.
            </p>

            {/* Features */}
            <div className="space-y-4">
              {[
                '📝 Smart Notes with Tags',
                '💼 Project Management',
                '💰 Client & Income Tracking',
                '📊 Beautiful Analytics'
              ].map((feature, index) => (
                <motion.div
                  key={feature}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="flex items-center gap-3 text-white/90"
                >
                  <span>{feature}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 
                      bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          {/* Theme Toggle */}
          <div className="flex justify-end mb-8">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 
                         hover:bg-slate-200 dark:hover:bg-slate-800 
                         dark:text-slate-400 transition-colors"
            >
              {isDark ? '☀️' : '🌙'}
            </button>
          </div>

          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 
                            flex items-center justify-center shadow-lg shadow-primary-500/30">
              <span className="text-2xl font-bold text-white">D</span>
            </div>
            <span className="text-2xl font-bold gradient-text">DaffaHub</span>
          </div>

          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Welcome back!
            </h2>
            <p className="text-slate-500 dark:text-slate-400">
              Sign in to continue to your dashboard
            </p>
          </div>

          {/* Quick Login Buttons */}
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => fillDemoCredentials('admin')}
              className="flex-1 px-4 py-2.5 rounded-xl border-2 border-dashed
                         border-primary-300 dark:border-primary-700 
                         hover:border-primary-500 dark:hover:border-primary-500
                         hover:bg-primary-50 dark:hover:bg-primary-900/20
                         text-sm font-medium text-primary-600 dark:text-primary-400
                         transition-all duration-200"
            >
              👑 Admin Login
            </button>
            <button
              onClick={() => fillDemoCredentials('demo')}
              className="flex-1 px-4 py-2.5 rounded-xl border-2 border-dashed
                         border-slate-300 dark:border-slate-600 
                         hover:border-slate-400 dark:hover:border-slate-500
                         hover:bg-slate-100 dark:hover:bg-slate-800
                         text-sm font-medium text-slate-600 dark:text-slate-400
                         transition-all duration-200"
            >
              👤 Demo Login
            </button>
          </div>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-slate-50 dark:bg-slate-900 text-slate-500">
                or enter credentials
              </span>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              error={errors.email}
              leftIcon={<EnvelopeIcon className="w-5 h-5" />}
              autoComplete="email"
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              error={errors.password}
              leftIcon={<LockClosedIcon className="w-5 h-5" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                >
                  {showPassword ? (
                    <EyeSlashIcon className="w-5 h-5" />
                  ) : (
                    <EyeIcon className="w-5 h-5" />
                  )}
                </button>
              }
              autoComplete="current-password"
            />

            {errors.submit && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 
                           border border-red-200 dark:border-red-800
                           text-sm text-red-600 dark:text-red-400"
              >
                {errors.submit}
              </motion.div>
            )}

            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={isLoading}
            >
              Sign In
            </Button>
          </form>

          {/* Footer */}
          <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Built with ❤️ by{' '}
            <a
              href="https://daffadev.my.id"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
            >
              Daffa Aditya Pratama
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
