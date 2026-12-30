import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { loginFormSchema, LoginFormValues } from '../utils/validators';
import { Navbar } from '../components/layout/Navbar';
import { Button } from '../components/ui/Button';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError('');
    try {
      const user = await login(values);
      pushToast({
        title: `Welcome back, ${user.fullName}`,
        description: `Signed in as ${user.role}`,
        tone: 'success',
      });
      const from = (location.state as { from?: string } | null)?.from;
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(
          user.role === 'ADMIN' ? '/admin' : user.role === 'STUDENT' ? '/student' : '/verify',
          { replace: true },
        );
      }
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Unable to sign in');
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
  };

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <Navbar />

      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:py-24">
        <div className="glass-card rounded-2xl p-7 shadow-glow sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Sign in to CertiChain</h1>
              <p className="text-xs text-slate-400">
                Access institutional, student, or verifier portals
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="name@university.edu"
                  className="h-11 w-full rounded-xl border border-slate-700 bg-navy-950 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  {...register('password')}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-xl border border-slate-700 bg-navy-950 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
              )}
            </div>

            {serverError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {serverError}
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              isLoading={isSubmitting}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="w-full"
            >
              Sign In
            </Button>
          </form>

          {/* Local Seed Quick-Fill Helper */}
          <div className="mt-6 rounded-xl border border-slate-800 bg-navy-950/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Seeded Sandbox Credentials (if enabled)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemo('registrar@stanford-demo.edu', 'Admin@12345')}
                className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-[11px] font-medium text-blue-300 hover:bg-blue-500/20"
              >
                Admin Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('aarav.sharma@student.edu', 'Student@12345')}
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/20"
              >
                Student Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('hr.verify@techcorp.io', 'Verifier@12345')}
                className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700"
              >
                Verifier Demo
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-cyan-400 hover:text-cyan-300">
              Create Student or Verifier Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
