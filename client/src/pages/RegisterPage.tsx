import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { registerFormSchema, RegisterFormValues } from '../utils/validators';
import { Navbar } from '../components/layout/Navbar';
import { Button } from '../components/ui/Button';

export const RegisterPage: React.FC = () => {
  const { register: registerAccount } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      role: 'STUDENT',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError('');
    try {
      const user = await registerAccount(values);
      pushToast({
        title: 'Account created',
        description: `Signed in as ${user.role}`,
        tone: 'success',
      });
      navigate(user.role === 'STUDENT' ? '/student' : '/verify', { replace: true });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <Navbar />

      <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
        <div className="glass-card rounded-2xl p-7 shadow-glow sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500">
              <UserPlus className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Create Your Account</h1>
              <p className="text-xs text-slate-400">
                Institutional administrator accounts are provisioned strictly by the university
                registrar.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Role Selector */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Account Role
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setValue('role', 'STUDENT', { shouldValidate: true })}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                    selectedRole === 'STUDENT'
                      ? 'border-cyan-500 bg-cyan-500/15 text-white'
                      : 'border-slate-700 bg-navy-950 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <p className="font-semibold">Student</p>
                  <p className="mt-0.5 text-[11px] opacity-80">Access & share your credentials</p>
                </button>
                <button
                  type="button"
                  onClick={() => setValue('role', 'VERIFIER', { shouldValidate: true })}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                    selectedRole === 'VERIFIER'
                      ? 'border-blue-500 bg-blue-500/15 text-white'
                      : 'border-slate-700 bg-navy-950 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <p className="font-semibold">Employer / Verifier</p>
                  <p className="mt-0.5 text-[11px] opacity-80">Verify applicant degrees</p>
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                <input
                  type="text"
                  {...register('fullName')}
                  placeholder="Aarav Sharma"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-400">{errors.fullName.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  {...register('email')}
                  placeholder="aarav@university.edu"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
                )}
              </div>

              {selectedRole === 'STUDENT' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Student ID
                  </label>
                  <input
                    type="text"
                    {...register('studentId')}
                    placeholder="STU-2025-1042"
                    className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  {errors.studentId && (
                    <p className="mt-1 text-xs text-rose-400">{errors.studentId.message}</p>
                  )}
                </div>
              )}

              <div className={selectedRole === 'VERIFIER' ? 'sm:col-span-2' : ''}>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {selectedRole === 'STUDENT' ? 'University / Institution' : 'Organization Name'}
                </label>
                <input
                  type="text"
                  {...register('institution')}
                  placeholder={
                    selectedRole === 'STUDENT' ? 'Stanford Institute' : 'TechCorp Hiring Inc.'
                  }
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              {selectedRole === 'STUDENT' && (
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Academic Department (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('department')}
                    placeholder="Computer Science & Engineering"
                    className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
                <input
                  type="password"
                  {...register('password')}
                  placeholder="Min 8 chars, upper, lower & number"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
                )}
              </div>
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
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-cyan-400 hover:text-cyan-300">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
