import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, LockKeyhole, Mail } from 'lucide-react';

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
    login_text?: string | null;
    login_bg?: string | null;
}

export default function Login({ status, canResetPassword, login_text, login_bg }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    const defaultQuote =
        'Sistem persetujuan dokumen terintegrasi: pengajuan digital, pelacakan status real-time, dan arsip dokumen tersimpan rapi di Google Drive.';

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-[#032b1e] flex items-center justify-center">
            <Head title="Log in" />

            {/* Full-bleed Background Image or Atmospheric Gradient */}
            {login_bg ? (
                <div
                    className="absolute inset-0 bg-cover bg-center scale-[1.02] transition-transform duration-1000"
                    style={{ backgroundImage: `url(${login_bg})` }}
                />
            ) : (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_#065f46_0%,_#032b1e_50%,_#021c14_100%)]" />
            )}

            {/* Multi-stop Brand Glass Overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#022a1c]/88 via-[#033b28]/78 to-[#07212b]/84" />

            {/* Subtle Decorative Ambient Glows */}
            <div className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-amber-300/10 blur-3xl" />

            {/* Main Centered Container */}
            <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-12 flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-14">
                {/* --- LEFT SIDE: THI Branding & Hero Copy --- */}
                <div className="w-full lg:w-[52%] text-white flex flex-col justify-between lg:min-h-[540px] space-y-6">
                    {/* Brand Header */}
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg shadow-black/20">
                            <img
                                src="/img/logo/logo2.png"
                                alt="THI-Approval System Logo"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <div className="leading-tight">
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-white">
                                THI-Approval System
                            </p>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-200/80">
                                YPI Tunas Harapan Ilahi
                            </p>
                        </div>
                    </div>

                    {/* Hero Headline & Description */}
                    <div className="hidden lg:block space-y-4 py-6">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300/85">
                            / PORTAL PERSETUJUAN DOKUMEN
                        </p>
                        <h2 className="text-4xl xl:text-[44px] font-bold tracking-tight text-white leading-[1.15] drop-shadow-sm">
                            Kelola persetujuan dokumen lembaga dengan presisi.
                        </h2>
                        <p className="text-sm xl:text-base text-emerald-50/80 leading-relaxed max-w-lg">
                            {login_text || defaultQuote}
                        </p>
                    </div>

                    {/* Desktop Footer */}
                    <div className="hidden lg:block text-xs text-white/60">
                        &copy; {new Date().getFullYear()} THI-Approval System &mdash; YPI Tunas Harapan Ilahi. Semua hak dilindungi.
                    </div>
                </div>

                {/* --- RIGHT SIDE: Glassmorphism Login Card --- */}
                <div className="w-full max-w-[420px] shrink-0">
                    <div className="relative rounded-3xl border border-white/20 bg-white/[0.11] backdrop-blur-2xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.55)] ring-1 ring-inset ring-white/15 p-6 sm:p-8 text-white">
                        {/* Top Glass Icon */}
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-inner">
                            <LockKeyhole className="h-5 w-5 text-emerald-200" />
                        </div>

                        {/* Greeting Header */}
                        <div className="text-center space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-200/85">
                                MASUK / SIGN IN
                            </p>
                            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white">
                                Assalamu&apos;alaikum
                            </h1>
                            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                                Silakan masuk ke akun Anda untuk mengakses THI-Approval System.
                            </p>
                        </div>

                        {status && (
                            <div className="mt-5 rounded-xl border border-emerald-300/30 bg-emerald-500/20 p-3 text-center text-xs sm:text-sm text-emerald-100">
                                {status}
                            </div>
                        )}

                        <form onSubmit={submit} className="mt-6 space-y-4">
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="email"
                                    className="text-[11px] font-semibold uppercase tracking-wider text-white/80"
                                >
                                    Alamat Email
                                </Label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55" />
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="nama@thi.web.id"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="h-11 rounded-xl border-white/20 bg-white/10 pl-10 text-white placeholder:text-white/45 transition-all focus-visible:border-emerald-300/70 focus-visible:bg-white/15 focus-visible:ring-emerald-300/40"
                                        required
                                        autoFocus
                                    />
                                </div>
                                {errors.email && (
                                    <p className="text-xs text-red-300">{errors.email}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="password"
                                    className="text-[11px] font-semibold uppercase tracking-wider text-white/80"
                                >
                                    Kata Sandi
                                </Label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55" />
                                    <Input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className="h-11 rounded-xl border-white/20 bg-white/10 pl-10 pr-10 text-white placeholder:text-white/45 transition-all focus-visible:border-emerald-300/70 focus-visible:bg-white/15 focus-visible:ring-emerald-300/40"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition-colors"
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="text-xs text-red-300">{errors.password}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-between pt-0.5">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="remember"
                                        name="remember"
                                        checked={data.remember}
                                        onCheckedChange={(checked) => setData('remember', checked === true)}
                                        className="border-white/40 bg-white/10 data-[state=checked]:border-emerald-500 data-[state=checked]:bg-emerald-500 data-[state=checked]:text-white"
                                    />
                                    <Label htmlFor="remember" className="cursor-pointer text-xs font-normal text-white/80">
                                        Ingat saya
                                    </Label>
                                </div>

                                {canResetPassword && (
                                    <Link
                                        href={route('password.request')}
                                        className="text-xs font-medium text-emerald-300 hover:text-emerald-200 hover:underline transition-colors"
                                    >
                                        Lupa kata sandi?
                                    </Link>
                                )}
                            </div>

                            <Button
                                className="mt-1 h-11 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white shadow-lg shadow-emerald-950/35 transition-all duration-200 hover:bg-emerald-500"
                                disabled={processing}
                            >
                                {processing ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : null}
                                <span>Masuk ke Sistem</span>
                                {!processing && <ArrowRight className="ml-2 h-4 w-4" />}
                            </Button>
                        </form>

                        {/* Divider */}
                        <div className="relative my-5">
                            <div className="absolute inset-0 flex items-center">
                                <span className="w-full border-t border-white/15" />
                            </div>
                            <div className="relative flex justify-center">
                                <span className="rounded-full border border-white/15 bg-white/15 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/80 backdrop-blur-sm">
                                    Atau lanjutkan dengan
                                </span>
                            </div>
                        </div>

                        {/* Google Login */}
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 w-full rounded-xl border-white/80 bg-white text-sm font-medium text-slate-800 shadow-md transition-all hover:bg-slate-100 hover:text-slate-900"
                            onClick={() => (window.location.href = route('auth.google'))}
                        >
                            <svg className="mr-2.5 h-4 w-4 shrink-0" viewBox="0 0 24 24">
                                <path
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                    fill="#4285F4"
                                />
                                <path
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                    fill="#34A853"
                                />
                                <path
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                    fill="#FBBC05"
                                />
                                <path
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                    fill="#EA4335"
                                />
                            </svg>
                            Masuk dengan Google
                        </Button>
                    </div>
                </div>

                {/* Mobile Footer */}
                <p className="lg:hidden text-center text-xs text-white/60">
                    &copy; {new Date().getFullYear()} THI-Approval System &mdash; YPI Tunas Harapan Ilahi.
                </p>
            </div>
        </div>
    );
}
