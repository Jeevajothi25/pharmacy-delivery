import React, { useState } from 'react';
import { auth, db } from '../firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { createNotification } from '../utils/notifications';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('customer');
  const [vehicleType, setVehicleType] = useState('Motorcycle');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) return setError('Passwords do not match');
    if (password.length < 6) return setError('Password must be at least 6 characters');
    if (role === 'delivery' && !phone.trim()) return setError('Phone number is required for delivery partners');

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        name,
        phone: phone || null,
        role: role.toLowerCase(),
        createdAt: new Date(),
        availability: role === 'delivery' ? true : null,
        lastLogin: new Date(),
      });

      if (role === 'delivery') {
        await setDoc(doc(db, 'deliveryPartners', user.uid), {
          userId: user.uid,
          name,
          email: user.email,
          phone,
          vehicleType,
          licenseNumber: '',
          isAvailable: true,
          totalDeliveries: 0,
          earnings: 0,
          createdAt: new Date(),
        });
      }

      await createNotification(user.uid, 'welcome', 'Welcome to PharmacyHub!', `Hi ${name}, your account has been created successfully.`);

      if (role === 'delivery') navigate('/delivery', { replace: true });
      else navigate('/customer', { replace: true });
    } catch (err) {
      console.error(err);
      setError('Failed to create account: ' + err.message);
    }

    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="absolute top-20 left-16 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-16 right-16 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }} />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 animate-pulse-glow brand-mark">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold brand-title mb-1">Join PharmacyHub</h1>
          <p className="text-muted">Create your account to get started</p>
        </div>

        <div className="glass-dark rounded-2xl p-8 border border-white/10">
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-xl mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-field">Full Name</label>
              <input type="text" className="input-field" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="label-field">Phone Number</label>
              <input type="tel" className="input-field" value={phone} onChange={(e) => setPhone(e.target.value)} required={role === 'delivery'} />
            </div>
            <div>
              <label className="label-field">Email</label>
              <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="label-field">Account Type</label>
              <select className="select-field" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="customer">Customer</option>
                <option value="delivery">Delivery Partner</option>
              </select>
            </div>
            {role === 'delivery' && (
              <div>
                <label className="label-field">Vehicle Type</label>
                <select className="select-field" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Car">Car</option>
                  <option value="Van">Van</option>
                  <option value="Bicycle">Bicycle</option>
                </select>
              </div>
            )}
            <div>
              <label className="label-field">Password</label>
              <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div>
              <label className="label-field">Confirm Password</label>
              <input type="password" className="input-field" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{' '}
            <span className="link-accent" onClick={() => navigate('/login')}>Sign in</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
