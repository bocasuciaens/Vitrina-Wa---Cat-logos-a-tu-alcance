import { CreditCard, LogIn, LogOut, User } from 'lucide-react';
import { getPlanDisplayName } from '../data/plans';
import { UserSession } from '../types/catalog';

interface SessionControlsProps {
  session: UserSession | null;
  onOpenSubscription: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function SessionControls({
  session,
  onOpenSubscription,
  onOpenLogin,
  onLogout,
}: SessionControlsProps) {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onOpenSubscription}
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <CreditCard className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <span>Suscripción</span>
      </button>

      {session ? (
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 max-w-[230px] sm:max-w-[300px]"
            title={`${session.email} · ${getPlanDisplayName(session.plan)}`}
          >
            {session.photoUrl ? (
              <img
                src={session.photoUrl}
                alt={session.displayName || session.email}
                referrerPolicy="no-referrer"
                className="w-4 h-4 rounded-full object-cover shrink-0"
              />
            ) : (
              <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className="font-medium text-slate-900 truncate">
              {session.email}
            </span>
            <span className="text-slate-300 shrink-0" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-semibold whitespace-nowrap shrink-0 px-1.5 py-0.5 rounded text-[11px] ${
                session.plan === 'trial'
                  ? 'bg-slate-200/80 text-slate-700'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {getPlanDisplayName(session.plan)}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Cerrar sesión</span>
            <span className="sm:hidden">Salir</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpenLogin}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogIn className="w-3.5 h-3.5 shrink-0" />
          <span>Iniciar sesión</span>
        </button>
      )}
    </div>
  );
}
