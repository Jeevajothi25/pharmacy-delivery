import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { auth } from '../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FaPills, FaCapsules, FaSyringe, FaHeartbeat } from 'react-icons/fa';
import { FiEye, FiEyeOff, FiUsers, FiTruck, FiShield } from 'react-icons/fi';
import ThemeToggle from './ThemeToggle';

const FLOATING_ICONS = [
  { Icon: FaPills, x: '8%', y: '15%', delay: 0, size: 28 },
  { Icon: FaCapsules, x: '85%', y: '20%', delay: 0.5, size: 32 },
  { Icon: FaSyringe, x: '12%', y: '70%', delay: 1, size: 24 },
  { Icon: FaHeartbeat, x: '78%', y: '65%', delay: 1.5, size: 30 },
  { Icon: FaPills, x: '90%', y: '45%', delay: 2, size: 22 },
  { Icon: FaCapsules, x: '5%', y: '45%', delay: 2.5, size: 26 },
];

const ROLES = [
  { id: 'customer', label: 'Customer', icon: FiUsers, desc: 'Order medicines' },
  { id: 'delivery', label: 'Delivery', icon: FiTruck, desc: 'Deliver orders' },
  { id: 'admin', label: 'Admin', icon: FiShield, desc: 'Manage platform' },
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState('customer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { currentUser, userRole } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser && userRole) {
      if (userRole === 'admin') navigate('/admin', { replace: true });
      else if (userRole === 'delivery') navigate('/delivery', { replace: true });
      else navigate('/customer', { replace: true });
    }
  }, [currentUser, userRole, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError('Failed to sign in. Please check your credentials.');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-bg-gradient" />
      <div className="login-bg-mesh" />

      {FLOATING_ICONS.map(({ Icon, x, y, delay, size }, i) => (
        <motion.div
          key={i}
          className="login-float-icon"
          style={{ left: x, top: y }}
          animate={{ y: [0, -18, 0], rotate: [0, 8, -8, 0] }}
          transition={{ duration: 5 + delay, repeat: Infinity, delay }}
        >
          <Icon size={size} />
        </motion.div>
      ))}

      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      <div className="login-container">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="login-hero hidden lg:flex"
        >
          <div className="login-hero-content">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="login-hero-icon"
            >
              <FaPills className="w-16 h-16 text-white" />
            </motion.div>
            <h1 className="text-4xl font-bold brand-title mb-3">PharmacyHub</h1>
            <p className="text-muted text-lg mb-8">Your trusted online pharmacy with real-time delivery tracking</p>

            <div className="login-stats">
              {[
                { value: '5000+', label: 'Customers Served' },
                { value: '24/7', label: 'Emergency Support' },
                { value: '99%', label: 'On-Time Delivery' },
              ].map((stat) => (
                <div key={stat.label} className="login-stat">
                  <span className="login-stat-value">{stat.value}</span>
                  <span className="login-stat-label">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="login-card-wrap"
        >
          <div className="lg:hidden text-center mb-6">
            <div className="brand-mark inline-flex mb-3">
              <FaPills className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl brand-title">PharmacyHub</h1>
          </div>

          <div className="glass-login-card">
            <h2 className="text-2xl font-bold text-white mb-1 font-display">Welcome Back!</h2>
            <p className="text-muted text-sm mb-6">Sign in to continue to your dashboard</p>

            <div className="role-cards mb-6">
              {ROLES.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  className={`role-card ${selectedRole === role.id ? 'active' : ''}`}
                >
                  <role.icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{role.label}</span>
                </button>
              ))}
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl mb-4 text-sm"
              >
                {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="label-field">Email</label>
                <input
                  type="email"
                  required
                  className="input-field w-full"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="label-field">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="input-field w-full pr-12"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="spinner w-5 h-5" />
                    Signing in...
                  </>
                ) : (
                  'Login'
                )}
              </motion.button>
            </form>

            <p className="mt-6 text-center text-muted text-sm">
              New User?{' '}
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="text-primary hover:text-primary-light font-medium transition-colors"
              >
                Register
              </button>
            </p>
          </div>

          <p className="text-center text-muted text-xs mt-6 lg:hidden">
            5000+ customers served · Secure & encrypted
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
