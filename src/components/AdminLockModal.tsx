import { AlertCircle, Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';

interface AdminLockModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string) => void;
}

type AdminStatusSource = 'env' | 'claimed' | 'unclaimed';

export function AdminLockModal({ open, onClose, onAuthenticated }: AdminLockModalProps) {
  const [statusLoading, setStatusLoading] = useState(false);
  const [source, setSource] = useState<AdminStatusSource | null>(null);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setStatusLoading(true);
    setErrorMsg(null);
    setPin('');
    setConfirmPin('');
    setShowPin(false);

    void fetch('/api/admin/status', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Gagal memeriksa status kunci admin.');
        return (await res.json()) as { source?: AdminStatusSource };
      })
      .then((data) => {
        if (!active) return;
        setSource(data.source ?? 'env');
      })
      .catch(() => {
        if (!active) return;
        setSource('env');
        setErrorMsg('Tidak dapat terhubung ke layanan verifikasi admin. Muat ulang halaman lalu coba lagi.');
      })
      .finally(() => {
        if (!active) return;
        setStatusLoading(false);
        window.setTimeout(() => inputRef.current?.focus(), 40);
      });

    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isFirstRunSetup = source === 'unclaimed';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = pin.trim();
    if (trimmed.length < 4) {
      setErrorMsg('PIN admin minimal 4 karakter.');
      return;
    }
    if (isFirstRunSetup && trimmed !== confirmPin.trim()) {
      setErrorMsg('Konfirmasi PIN tidak cocok.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const endpoint = isFirstRunSetup ? '/api/admin/claim' : '/api/admin/login';
      const payload = isFirstRunSetup
        ? { pin: trimmed, confirmPin: confirmPin.trim() }
        : { pin: trimmed };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        error?: string;
        needsSetup?: boolean;
      };

      if (!res.ok || !data.token) {
        if (data.needsSetup) {
          setSource('unclaimed');
        }
        setErrorMsg(data.error ?? 'Verifikasi PIN gagal. Silakan coba lagi.');
        return;
      }

      onAuthenticated(data.token);
      onClose();
    } catch {
      setErrorMsg('Gagal menghubungi server verifikasi. Periksa koneksi Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFirstRunSetup ? 'Buat PIN Mode Admin' : 'Masuk Mode Admin'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040912]/82 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/12 bg-[#0A1322] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D5EA6]/30 text-[#F5C400]">
              {isFirstRunSetup ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                {isFirstRunSetup ? 'Atur PIN Admin Pertama' : 'Buka Mode Admin'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {isFirstRunSetup
                  ? 'Kunci akses edit posisi & unggah file'
                  : 'Pengunjung lain tetap dalam mode hanya-lihat'}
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

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          {statusLoading ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Memeriksa status kunci admin...
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-slate-300">
                {isFirstRunSetup
                  ? 'Buat PIN rahasia Anda untuk mengaktifkan akses edit posisi elemen, unggah model 3D SketchUp, dan pengelolaan foto desain.'
                  : 'Masukkan PIN admin untuk mengaktifkan tombol Atur Posisi serta fitur unggah atau hapus foto dan model 3D.'}
              </p>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="admin-pin-input"
                    className="mb-1.5 block text-[11px] font-medium text-slate-400"
                  >
                    {isFirstRunSetup ? 'PIN / Kata Sandi Admin Baru' : 'PIN / Kata Sandi Admin'}
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      ref={inputRef}
                      id="admin-pin-input"
                      type={showPin ? 'text' : 'password'}
                      autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Minimal 4 karakter"
                      className="w-full rounded-lg border border-white/12 bg-[#050B14] py-2 pr-9 pl-9 text-xs text-white placeholder-slate-500 focus:border-[#26A6E8] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {isFirstRunSetup && (
                  <div>
                    <label
                      htmlFor="admin-pin-confirm"
                      className="mb-1.5 block text-[11px] font-medium text-slate-400"
                    >
                      Konfirmasi PIN Admin
                    </label>
                    <input
                      id="admin-pin-confirm"
                      type={showPin ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      placeholder="Ulangi PIN yang sama"
                      className="w-full rounded-lg border border-white/12 bg-[#050B14] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#26A6E8] focus:outline-none"
                    />
                  </div>
                )}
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
                  type="submit"
                  disabled={submitting || pin.trim().length < 4}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C400] px-4 py-2 text-xs font-semibold text-[#071324] transition-colors hover:bg-[#FFD633] disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Memverifikasi...'
                      : isFirstRunSetup
                        ? 'Simpan & Buka Admin'
                        : 'Buka Mode Admin'}
                  </span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
