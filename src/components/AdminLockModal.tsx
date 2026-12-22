import { AlertCircle, ShieldCheck, X } from 'lucide-react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { useEffect, useState } from 'react';
import {
  ADMIN_EMAIL,
  auth,
  googleProvider,
  isAuthorizedAdmin,
} from '../config/firebase';

interface AdminLockModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

function describeAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Jendela login Google ditutup sebelum selesai.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up login diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba lagi.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain ini belum diizinkan di Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Metode login Google belum diaktifkan di Firebase Console → Authentication → Sign-in method.';
  }
  return 'Gagal masuk menggunakan akun Google. Periksa koneksi Anda lalu coba lagi.';
}

export function AdminLockModal({ open, onClose, onAuthenticated }: AdminLockModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdmin(result.user)) {
        await signOut(auth);
        setErrorMsg(
          `Akun ${result.user.email ?? 'ini'} tidak memiliki akses admin. Masuk menggunakan ${ADMIN_EMAIL}.`,
        );
        return;
      }
      onAuthenticated();
      onClose();
    } catch (err) {
      setErrorMsg(describeAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Masuk Mode Admin"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040912]/82 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/12 bg-[#0A1322] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D5EA6]/30 text-[#F5C400]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                Buka Mode Admin
              </h2>
              <p className="text-[11px] text-slate-400">
                Pengunjung publik tetap dalam mode hanya-lihat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog mode admin"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-slate-300">
            Masuk dengan akun Google admin yang terdaftar untuk mengunggah dan menghapus foto
            desain langsung ke database cloud Firebase (otomatis terlihat oleh semua pengunjung
            publik).
          </p>

          <div className="rounded-lg border border-white/10 bg-[#050B14] px-3 py-2 text-[11px] text-slate-400">
            Email admin: <span className="font-medium text-slate-200">{ADMIN_EMAIL}</span>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-red-400/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleSignIn()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.8-.07-1.57-.2-2.31H12v4.37h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.09 3.57-5.17 3.57-8.67Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l4-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.63l4 3.09c.95-2.85 3.6-4.95 6.73-4.95Z"
                />
              </svg>
              <span>{submitting ? 'Memverifikasi...' : 'Masuk dengan Google'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
