import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { ArrowRight, Loader2, LayoutGrid } from 'lucide-react';

export default function Login({ status, canResetPassword, login_text, login_bg }: {
    status?: string,
    canResetPassword: boolean,
    login_text?: string | null,
    login_bg?: string | null
}) {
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

    const defaultQuote = "Streamline your document workflows with our powerful, automated approval system. Build, submit, and track in seconds.";

    return (
        <div className="w-full h-screen flex overflow-hidden bg-white">
            <Head title="Log in" />

            {/* --- LEFT SIDE: Branding / Decorative --- */}
            <div
                className={`hidden lg:flex w-1/2 text-primary-foreground p-12 flex-col justify-between relative overflow-hidden transition-all duration-700 ${!login_bg ? 'bg-primary' : ''}`}
                style={login_bg ? {
                    backgroundImage: `url(${login_bg})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                } : {}}
            >
                {/* Overlay for better readability if background image exists */}
                {login_bg && <div className="absolute inset-0 bg-black/40 z-0"></div>}

                {/* Background Pattern (Subtle grid) - only if no bg image */}
                {!login_bg && (
                    <div className="absolute inset-0 opacity-10"
                        style={{ backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
                    </div>
                )}

                {/* Branding */}
                <div className="relative z-10 flex items-center gap-2">
                    <img
                        src="/img/logo/logo-thi-white.svg"
                        alt="Logo"
                        className="h-10 w-auto drop-shadow-md"
                    />
                </div>

                {/* Footer Quote */}
                <div className="relative z-10 max-w-lg">
                    <blockquote className="text-2xl font-medium leading-relaxed drop-shadow-md">
                        "{login_text || defaultQuote}"
                    </blockquote>
                </div>
            </div>


            {/* --- RIGHT SIDE: Login Form --- */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative">
                {/* Mobile Logo */}
                <div className="absolute top-8 left-8 lg:hidden">
                    <ApplicationLogo className="w-10 h-10" />
                </div>

                <div className="w-full max-w-[400px] space-y-8">
                    <div className="text-center lg:text-left">
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Welcome back</h1>
                        <p className="mt-2 text-sm text-gray-500">
                            Enter your email below to access your account
                        </p>
                    </div>

                    {status && (
                        <div className="p-3 bg-green-50 text-green-600 text-sm rounded-md border border-green-100">
                            {status}
                        </div>
                    )}

                    <form onSubmit={submit} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email address</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="name@example.com"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="h-11 bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                                required
                                autoFocus
                            />
                            {errors.email && <div className="text-sm text-red-500">{errors.email}</div>}
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="password">Password</Label>
                                {canResetPassword && (
                                    <Link
                                        href={route('password.request')}
                                        className="text-sm font-medium text-black hover:underline"
                                    >
                                        Forgot password?
                                    </Link>
                                )}
                            </div>
                            <Input
                                id="password"
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="h-11 bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                                required
                            />
                            {errors.password && <div className="text-sm text-red-500">{errors.password}</div>}
                        </div>

                        <div className="flex items-center">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    checked={data.remember}
                                    onCheckedChange={(checked) => setData('remember', checked === true)}
                                />
                                <Label htmlFor="remember" className="text-sm text-gray-500 font-normal cursor-pointer">
                                    Remember for 30 days
                                </Label>
                            </div>
                        </div>

                        <Button
                            className="w-full h-11 text-base bg-primary hover:bg-primary/90 text-primary-foreground rounded-md transition-all duration-200"
                            disabled={processing}
                        >
                            {processing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sign In
                        </Button>
                    </form>

                    {/* Divider */}
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-gray-200" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-white px-2 text-gray-500">Or continue with</span>
                        </div>
                    </div>

                    {/* Google Login */}
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full h-11 text-base border-gray-200 hover:bg-gray-50"
                        onClick={() => window.location.href = route('auth.google')}
                    >
                        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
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
                        Continue with Google
                    </Button>

                </div>
            </div>
        </div>
    );
}
