import { useState } from 'react';
import { BAKERY_HERO_IMAGE } from '../lib/constants';
import { Wheat } from 'lucide-react';

interface SignInScreenProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  error: string | null;
}

export function SignInScreen({ onSignIn, signingIn, error }: SignInScreenProps) {
  const [heroFailed, setHeroFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#FFF9F5] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Colorful editorial photography panel */}
      <div className="relative lg:col-span-7 min-h-[280px] lg:min-h-screen overflow-hidden bg-[#2D1B36]">
        {!heroFailed ? (
          <img
            src={BAKERY_HERO_IMAGE}
            alt="Artisan sourdough loaves and butter croissants arranged on a morning bakery counter"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#2D1B36] via-[#6D2853] to-[#BE123C] flex items-center justify-center">
            <Wheat className="w-16 h-16 text-white/30" strokeWidth={1.25} />
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#2D1B36]/90 via-[#2D1B36]/40 to-[#D97706]/10"
          aria-hidden="true"
        />
        <div className="relative z-10 h-full flex flex-col justify-between p-8 lg:p-14 text-white">
          <div className="text-lg font-display font-medium tracking-tight text-[#FDE68A]">
            Hearth &amp; Flour
          </div>
          <div className="max-w-xl">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-medium leading-[1.1] tracking-tight text-balance">
              Morning bake to closing till, balanced in rupees.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-white/90 leading-relaxed max-w-md">
              Record daily counter sales, wholesale deliveries, flour and butter invoices, staff payroll, and monthly profit margins in one lively bakery ledger.
            </p>
          </div>
        </div>
      </div>

      {/* Vibrant sign-in action panel */}
      <div className="lg:col-span-5 flex flex-col justify-center px-8 py-12 sm:px-14 bg-white border-l border-[#F3E1D8]">
        <div className="w-full max-w-sm mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#2D1B36] tracking-tight">
            Open your bakery ledger
          </h2>
          <p className="mt-3 text-sm text-[#6B5B73] leading-relaxed">
            Sign in with Google to keep your ₹ income, expenses, and colorful profit reports synced privately across devices.
          </p>

          <div className="mt-8 space-y-4">
            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={signingIn}
              className="w-full min-h-[46px] px-5 py-2.5 flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#E11D48] to-[#D9465E] text-white text-sm font-medium hover:from-[#BE123C] hover:to-[#E11D48] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{signingIn ? 'Signing in…' : 'Continue with Google'}</span>
            </button>

            {error && (
              <p className="text-sm text-[#BE123C] leading-snug" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="mt-10 pt-6 border-t border-[#F3E1D8] space-y-2.5 text-xs text-[#7D6B85]">
            <p>Private workspace — only your Google account can view or edit your entries.</p>
            <p>Formatted in Indian Rupees (₹) with clean CSV exports anytime.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
