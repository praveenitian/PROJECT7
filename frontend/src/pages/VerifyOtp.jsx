import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FileSearch,
  ShieldCheck,
  Loader2,
  ArrowRight,
  RotateCw,
  ArrowLeft,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyOtp } = useAuth();

  const email = location.state?.email || '';

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!email) {
      navigate('/login', { replace: true });
    } else {
      inputRefs.current[0]?.focus();
    }
  }, [email, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!email) return null;

  const otpValue = digits.join('');

  const handleChange = (index, value) => {
    const numeric = value.replace(/\D/g, '');
    if (!numeric) {
      const updated = [...digits];
      updated[index] = '';
      setDigits(updated);
      return;
    }

    if (numeric.length > 1) {
      const updated = [...digits];
      for (let i = 0; i < numeric.length && index + i < OTP_LENGTH; i++) {
        updated[index + i] = numeric[i];
      }
      setDigits(updated);
      const nextIndex = Math.min(index + numeric.length, OTP_LENGTH - 1);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    const updated = [...digits];
    updated[index] = numeric;
    setDigits(updated);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const updated = Array(OTP_LENGTH).fill('');
    for (let i = 0; i < pasted.length; i++) {
      updated[i] = pasted[i];
    }
    setDigits(updated);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otpValue.length !== OTP_LENGTH) {
      toast.error('Please enter the complete 6-digit OTP.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyOtp(email, otpValue);
      toast.success('Email verified! Welcome to Resume Analyser.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const msg =
        error.response?.data?.message || 'Verification failed. Please try again.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      const response = await api.post('/auth/resend-otp', { email });
      toast.success(response.data?.message || 'A new OTP has been sent.');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } catch (error) {
      const retryAfter = error.response?.data?.retryAfterSeconds;
      if (retryAfter) {
        setCooldown(retryAfter);
      }
      toast.error(
        error.response?.data?.message || 'Could not resend OTP right now.'
      );
    } finally {
      setResending(false);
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
            Verify your email address to unlock your workspace
          </p>
        </div>

        {/* OTP Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs p-7 sm:p-8 transition-colors duration-200">
          <div className="flex items-center gap-2.5 mb-2">
            <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" />
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Enter 6-digit verification code
            </h1>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
            We sent a verification code to{' '}
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {email}
            </span>
            . It expires in <span className="font-mono tabular-nums">10</span>{' '}
            minutes.
          </p>

          <form onSubmit={handleVerify} className="space-y-6">
            <div
              className="flex items-center justify-between gap-2"
              onPaste={handlePaste}
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  aria-label={`OTP digit ${index + 1}`}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-11 h-12 sm:w-12 sm:h-14 text-center font-mono tabular-nums text-xl font-bold text-zinc-900 dark:text-zinc-100 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/60 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600 dark:focus:border-teal-500 transition-colors"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting || otpValue.length !== OTP_LENGTH}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Verify &amp; Continue
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Resend OTP */}
          <div className="mt-6 pt-5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-sm">
            <span className="text-zinc-500 dark:text-zinc-400">
              Didn&apos;t receive the code?
            </span>
            <button
              type="button"
              disabled={cooldown > 0 || resending}
              onClick={handleResend}
              className="inline-flex items-center gap-1.5 font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300 disabled:text-zinc-400 dark:disabled:text-zinc-600 disabled:cursor-not-allowed cursor-pointer font-mono tabular-nums"
            >
              {resending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCw className="w-3.5 h-3.5" />
              )}
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>

          <div className="mt-4 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtp;
