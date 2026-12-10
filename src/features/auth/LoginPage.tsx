import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { TradeSureLogo } from '@/components/brand/TradeSureLogo';
import { ErrorBanner } from '@/components/feedback/StatePanels';
import { Button, Input } from '@/components/ui/Primitives';
import { ROLE_LABELS } from '@/constants/roles';
import { useAuth } from '@/features/auth/AuthContext';
import { getInitials } from '@/lib/formatters';
import { tradeSureRepo } from '@/services/repositories';

const loginSchema = z.object({
  email: z.string().email('Enter a valid demo email address'),
  password: z.string().min(4, 'Enter any 4+ character demo passphrase'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { loginAsDemoUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'yuvraj.vikhe@tradesure.demo',
      password: 'demo-session',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const matched = users.find(
      (u) => u.email.toLowerCase() === values.email.toLowerCase() && u.status === 'ACTIVE',
    );
    if (!matched) {
      setAuthError(
        'Demo account not found or inactive. Select one of the five simulated team personas below.',
      );
      return;
    }
    try {
      await loginAsDemoUser(matched.id);
      navigate('/dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleQuickDemoLogin = async (userId: string) => {
    setAuthError(null);
    setSubmittingId(userId);
    try {
      await loginAsDemoUser(userId);
      navigate('/dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <main className="grid min-h-screen bg-canvas lg:grid-cols-12">
      {/* Left Institutional Brand & Architecture Visual */}
      <section className="hidden lg:col-span-5 lg:flex flex-col justify-between bg-navy-900 p-10 text-white">
        <div>
          <TradeSureLogo variant="light" />
          <div className="mt-10 max-w-md space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded border border-teal-700/60 bg-teal-800/30 px-2.5 py-1 text-[11px] font-medium text-teal-100">
              <ShieldCheck className="h-3.5 w-3.5" /> Simulated Institutional Operations Console
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Find the difference. Understand the reason. Resolve it with confidence.
            </h1>
            <p className="text-xs leading-relaxed text-slate-300">
              Explainable post-trade confirmation reconciliation, three-way SSI settlement readiness,
              and human-approved exception resolution for Indian cash-equity operations (T+1).
            </p>
          </div>
        </div>

        {/* Original Geometric Three-Way Verification Schematic */}
        <div className="my-8 rounded-md border border-white/10 bg-navy-800/70 p-5">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Three-Way Control Architecture
          </p>
          <svg
            viewBox="0 0 360 140"
            className="w-full"
            aria-label="Three-way trade matching diagram connecting OMS, Broker Document, and Approved SSI"
          >
            <rect x="8" y="16" width="100" height="44" rx="4" fill="#111C2E" stroke="#334155" />
            <text x="58" y="35" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontWeight="600">
              INTERNAL OMS
            </text>
            <text x="58" y="49" textAnchor="middle" fill="#94A3B8" fontSize="8">
              INR 1,500.00 • 1,000
            </text>

            <rect x="130" y="16" width="100" height="44" rx="4" fill="#111C2E" stroke="#0F766E" />
            <text x="180" y="35" textAnchor="middle" fill="#CCFBF1" fontSize="9" fontWeight="600">
              EVIDENCE ENGINE
            </text>
            <text x="180" y="49" textAnchor="middle" fill="#5EEAD4" fontSize="8">
              Page / Cell Passport
            </text>

            <rect x="252" y="16" width="100" height="44" rx="4" fill="#111C2E" stroke="#334155" />
            <text x="302" y="35" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontWeight="600">
              BROKER DOC
            </text>
            <text x="302" y="49" textAnchor="middle" fill="#FCA5A5" fontSize="8">
              INR 1,505.00 (+5)
            </text>

            <line x1="108" y1="38" x2="130" y2="38" stroke="#0F766E" strokeWidth="1.5" />
            <line x1="230" y1="38" x2="252" y2="38" stroke="#DC5252" strokeWidth="1.5" strokeDasharray="3 2" />
            <line x1="180" y1="60" x2="180" y2="86" stroke="#0F766E" strokeWidth="1.5" />

            <rect x="78" y="86" width="204" height="40" rx="4" fill="#0F766E" fillOpacity="0.2" stroke="#0F766E" />
            <text x="180" y="104" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600">
              HUMAN MAKER-CHECKER RESOLUTION
            </text>
            <text x="180" y="117" textAnchor="middle" fill="#CCFBF1" fontSize="8">
              Approved SSI • Immutable Audit Trail
            </text>
          </svg>
        </div>

        <p className="text-[11px] text-slate-400">
          Demonstration Environment Only — No live trading, real bank accounts, or external AI calls.
        </p>
      </section>

      {/* Right Login & Demo Persona Selection */}
      <section className="flex flex-col justify-center px-6 py-10 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <TradeSureLogo variant="dark" />
          </div>

          <div>
            <h2 className="text-xl font-semibold tracking-tight text-navy-800">
              Sign in to Operations Console
            </h2>
            <p className="mt-1 text-xs text-mutedText">
              Simulated frontend authentication — do not enter real institutional passwords.
            </p>
          </div>

          {authError && <ErrorBanner title="Sign-in Failed" message={authError} />}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4 rounded-md border border-border bg-surface p-5"
          >
            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-medium text-navy-800">
                Demo Email Address
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-[11px] text-critical-800">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-xs font-medium text-navy-800">
                Demo Passphrase
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  className="pr-9"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1.5 rounded p-1 text-mutedText hover:text-navy-800"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-[11px] text-critical-800">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="h-9 w-full font-semibold"
            >
              <Lock className="h-3.5 w-3.5" />
              {isSubmitting ? 'Signing in...' : 'Sign In to Demo Workspace'}
            </Button>
          </form>

          {/* Five Official Team Demo Accounts */}
          <div className="rounded-md border border-border bg-surface p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-navy-800">
                Quick-Select Simulated Demo Accounts
              </h3>
              <span className="text-[10px] font-medium uppercase tracking-wider text-mutedText">
                One-Click Role Switch
              </span>
            </div>
            <div className="space-y-1.5">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={submittingId !== null || u.status !== 'ACTIVE'}
                  onClick={() => {
                    setValue('email', u.email);
                    handleQuickDemoLogin(u.id);
                  }}
                  className="flex w-full items-center justify-between rounded border border-border bg-subtle/60 px-3 py-2 text-left transition-colors hover:border-teal-700 hover:bg-teal-50/40 disabled:opacity-50"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded bg-navy-800 text-[11px] font-semibold text-white">
                      {getInitials(u.fullName)}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-navy-800">{u.fullName}</p>
                      <p className="text-[11px] text-mutedText">{u.title}</p>
                    </div>
                  </div>
                  <span className="rounded border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-navy-800">
                    {submittingId === u.id ? 'Opening...' : ROLE_LABELS[u.role]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
