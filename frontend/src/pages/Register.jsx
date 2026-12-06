import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, FileSearch, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const nameError =
    touched.name && name.trim().length < 2
      ? 'Please enter your full name (at least 2 characters).'
      : '';
  const emailError =
    touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? 'Please enter a valid email address.'
      : '';
  const passwordError =
    touched.password && password.length < 6
      ? 'Password must be at least 6 characters.'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });

    if (
      name.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 6
    ) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await register(name.trim(), email.trim(), password);
      toast.success(res.message || 'OTP sent to your email.');
      navigate('/verify-otp', {
        replace: true,
        state: { email: res.email || email.trim().toLowerCase() },
      });
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        'Registration failed. Please check your details.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-[#F8F8F7] dark:bg-zinc-950 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] dark:bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:20px_20px] px-4 py-10 transition-colors duration-200">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
              <FileSearch className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Resume Analyser
            </span>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            ATS scoring, skill-gap breakdown, and role-specific preparation
          </p>
        </div>

        {/* Registration Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs p-7 sm:p-8 transition-colors duration-200">
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-6">
            Create an account
          </h1>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="register-name"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Full name
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                placeholder="Praveen Meghwal"
                className={`w-full px-3.5 py-2.5 rounded-md border text-sm bg-white dark:bg-zinc-950/60 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors focus:outline-none focus:ring-2 ${
                  nameError
                    ? 'border-rose-300 dark:border-rose-500/40 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-zinc-200 dark:border-zinc-800 focus:ring-teal-600/20 focus:border-teal-600 dark:focus:border-teal-500'
                }`}
              />
              {nameError && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Email address
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                placeholder="you@example.com"
                className={`w-full px-3.5 py-2.5 rounded-md border text-sm bg-white dark:bg-zinc-950/60 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors focus:outline-none focus:ring-2 ${
                  emailError
                    ? 'border-rose-300 dark:border-rose-500/40 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-zinc-200 dark:border-zinc-800 focus:ring-teal-600/20 focus:border-teal-600 dark:focus:border-teal-500'
                }`}
              />
              {emailError && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, password: true }))
                  }
                  placeholder="At least 6 characters"
                  className={`w-full px-3.5 py-2.5 pr-10 rounded-md border text-sm bg-white dark:bg-zinc-950/60 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors focus:outline-none focus:ring-2 ${
                    passwordError
                      ? 'border-rose-300 dark:border-rose-500/40 focus:ring-rose-500/20 focus:border-rose-500'
                      : 'border-zinc-200 dark:border-zinc-800 focus:ring-teal-600/20 focus:border-teal-600 dark:focus:border-teal-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {passwordError && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
