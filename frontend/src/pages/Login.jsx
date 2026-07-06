import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Lock, Eye, EyeOff } from 'lucide-react';
import Spinner from '../components/Spinner';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      await login(username, password);
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full relative">
      {/* Background Image Layer */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-slate-900 opacity-40 z-10"></div>
        <div 
          className="absolute inset-0 bg-cover bg-center z-0" 
          style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuBkmioskyPPA4dYL6FJMwJ6TLoYDyFsoR82IEQ4I7LGKRJJNRh07hc01h8alAwkylfFHKZrTj02mxWHoR0-r0v9PGQBHz5jfI34QpOr3eRcsLXmOYnt1F3OV2QVu4b6eDFkqEhhROMnLITUL1yE-fNsHu52ntlb81UN4GsmrkWbdPBZfRjchVgUt0kVIpvXoMYmvHl_0zRLhS57DYT7_LHTuCWpBb7sfz0DC40hap34N0wh9AdVBE-l4dKM7Xpfi3XCXFYHxINgucQ')" }}
        ></div>
      </div>
      
      {/* Login Container */}
      <main className="relative z-20 flex h-full items-center justify-center p-4">
        <div className="w-full max-w-md rounded-sm bg-white/60 backdrop-blur-md border border-white/40 p-8 shadow-2xl relative overflow-hidden">
          
          {/* Decorative Edge */}
          <div className="absolute top-0 left-0 w-full h-1 bg-[#AC1618]"></div>
          
          {/* Header section */}
          <div className="flex flex-col items-center mb-10 text-center">
            <div className="bg-white p-2 rounded-sm shadow-md mb-6 border border-white/60 flex items-center justify-center h-20 w-20">
              <img 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuARFCZBwWXvzxQ9SZxa7Uqq74s-KGxyIdJ5LLKE7Drchf_b2gvLmsC2OKH2aKD_lQ4lAVMmnuzT1Da4Y1xpNnfeOJoHsGINkpJ8wG8GM05ZiojF97tSs8cLXsr1SgbAAk0TlIVVr7iUw4xHWCNoSpuiVmnjc9PBFN-QeIB1sQkv1cuJxMU1b5LcUMXmsG89Rx7_ZnNpe3LPU-HgskbnZEI6VsHvuC_20kaPSNUe9S28R1xr_L9ckfBihqL1fZsXZpSAhmTUtQ5EOMY" 
                alt="Hindalco Logo" 
                className="w-full h-auto"
              />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 mb-1 drop-shadow-sm uppercase">CPP Anomaly Detection</h1>
            <p className="text-sm font-bold tracking-wide text-slate-700">Hindalco Hirakud</p>
          </div>
          
          {/* Form section */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username Field */}
            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1.5 uppercase tracking-wider drop-shadow-sm" htmlFor="username">Username</label>
              <div className="relative">
                <input 
                  className="block w-full rounded-sm border border-slate-300 bg-white/70 py-2.5 px-3 text-sm focus:outline-none focus:border-[#AC1618] focus:ring-1 focus:ring-[#AC1618] text-slate-900 placeholder-slate-500 font-medium transition-all" 
                  id="username" 
                  type="text" 
                  placeholder="Enter operator ID" 
                  required 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500">
                  <User size={16} />
                </div>
              </div>
            </div>
            
            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1.5 uppercase tracking-wider drop-shadow-sm" htmlFor="password">Password</label>
              <div className="relative">
                <input 
                  className="block w-full rounded-sm border border-slate-300 bg-white/70 py-2.5 px-3 text-sm focus:outline-none focus:border-[#AC1618] focus:ring-1 focus:ring-[#AC1618] text-slate-900 placeholder-slate-500 font-medium transition-all" 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••" 
                  required 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 hover:text-slate-800 transition-colors focus:outline-none" 
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            
            {/* Error Message */}
            {error && (
              <div className="text-[#AC1618] text-sm bg-red-100/80 backdrop-blur-sm p-3 rounded-sm border border-red-300 font-bold shadow-sm">
                {error}
              </div>
            )}
            
            <div className="pt-2">
              <button 
                type="submit"
                disabled={loading}
                className="flex w-full justify-center items-center rounded-sm bg-[#AC1618] px-4 py-3 text-sm font-bold tracking-wide uppercase text-white hover:bg-[#8f1214] transition-all duration-200 hover:-translate-y-[1px] shadow-md hover:shadow-lg disabled:opacity-70 disabled:hover:translate-y-0" 
              >
                {loading ? <Spinner className="w-5 h-5 border-white border-b-transparent" /> : 'Secure Login'}
              </button>
            </div>
          </form>
          
          {/* Footer Note */}
          <div className="mt-8 border-t border-white/40 pt-5 text-center">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-700 flex items-center justify-center gap-1.5 drop-shadow-sm">
              <Lock size={12} className="text-[#AC1618]" />
              Authorized Access Only
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
