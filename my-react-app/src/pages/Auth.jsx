import React, { useState } from 'react';
import { loginUser, registerUser } from '../utils/authService';

function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('tenant');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await loginUser(formData.email, formData.password);
        // No manual redirect here — App.jsx listens for Supabase's auth
        // state change and automatically swaps in the right dashboard
        // once the session updates. Keeping redirect logic in one place
        // avoids relying on react-router being set up in this component.
      } else {
        await registerUser({
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName,
          phone: formData.phone,
          role: role,
        });

        setIsLogin(true);
        setError('Registration successful! You can now sign in.');
      }
    } catch (err) {
      console.error('Auth process error:', err);
      setError(
        err.message || (isLogin ? 'Login failed. Please try again.' : 'Registration failed. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-900 p-4 font-sans text-slate-800">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl flex flex-col md:flex-row overflow-hidden min-h-155">

        {/* Left Side: Gradient Banner */}
        <div className="w-full md:w-[42%] bg-linear-to-b from-brand-blue to-[#07162c] p-10 flex flex-col justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1.5 rounded-xl shadow-md w-22 h-20 flex items-center justify-center overflow-hidden">
              <img src="/logo.png" alt="Propel Hub Logo" className="w-full h-full object-contain object-left" />
            </div>
            <div>
              <p className="text-[10px] text-blue-200 tracking-widest uppercase font-semibold">Apartment Finder</p>
            </div>
          </div>

          <div className="my-10 md:my-0">
            <h1 className="text-3xl md:text-4xl font-bold mb-4 leading-tight font-serif">
              Rent Smart.<br />
              <span className="text-cyan-400">Interact Directly.</span>
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Propel connects renters with verified property owners for a frictionless, direct-messaging leasing experience in Nairobi, Kenya.
            </p>
          </div>

          <div className="text-[10px] text-slate-400 tracking-widest uppercase">Propel Hub Standard</div>
        </div>

        {/* Right Side: Authentication Form */}
        <div className="w-full md:w-[58%] p-8 md:p-12 flex flex-col justify-center bg-white">

          <div className="bg-slate-100 p-1.5 rounded-2xl flex mb-8 w-full max-w-md mx-auto shadow-inner">
            <button
              type="button"
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 ${isLogin ? 'bg-white text-slate-900 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 ${!isLogin ? 'bg-white text-slate-900 shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Register Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 max-w-md mx-auto w-full">

            {!isLogin && (
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-1.5">Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="e.g. Mantandela Omondi"
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-900 transition-all"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-1.5">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="e.g. tenant@propel.com"
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-900 transition-all"
              />
            </div>

            {!isLogin && (
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="e.g. +254 712 345678"
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-900 transition-all"
                />
              </div>
            )}

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[11px] font-bold tracking-wider text-slate-400 uppercase">Password</label>
                {isLogin && <a href="#forgot" className="text-xs text-blue-600 font-semibold hover:underline">Forgot password?</a>}
              </div>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="••••••••"
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-900 transition-all"
              />
            </div>

            {!isLogin && (
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-2.5">Account Objective</label>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    onClick={() => setRole('tenant')}
                    className={`p-3 rounded-xl border-2 cursor-pointer flex flex-col items-center justify-center transition-all duration-200 ${
                      role === 'tenant'
                        ? 'border-brand-blue bg-blue-50 text-brand-blue shadow-xs'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-brand-blue/50 hover:bg-slate-50/50 hover:text-slate-700'
                    }`}
                  >
                    <span className="text-xs font-bold text-center">I want to find apartments</span>
                  </div>
                  <div
                    onClick={() => setRole('landlord')}
                    className={`p-3 rounded-xl border-2 cursor-pointer flex flex-col items-center justify-center transition-all duration-200 ${
                      role === 'landlord'
                        ? 'border-brand-blue bg-blue-50 text-brand-blue shadow-xs'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-brand-blue/50 hover:bg-slate-50/50 hover:text-slate-700'
                    }`}
                  >
                    <span className="text-xs font-bold text-center">I want to list apartments</span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-blue hover:bg-[#0041a3] disabled:bg-slate-400 text-white py-3 px-4 rounded-xl font-semibold text-sm transition-all shadow-md mt-4 flex items-center justify-center"
            >
              {loading ? 'Processing...' : isLogin ? 'Sign In →' : 'Complete Registration →'}
            </button>

            {error && (
              <div className={`border text-xs font-medium px-4 py-3 rounded-xl mt-4 text-center ${
                error.includes('successful')
                  ? 'bg-green-50 border-green-200 text-green-600'
                  : 'bg-red-50 border-red-200 text-red-600'
              }`}>
                {error}
              </div>
            )}
          </form>
        </div>

      </div>
    </div>
  );
}

export default Auth;