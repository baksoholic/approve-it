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

                {/* Quote / Content */}
                <div className="relative z-10 max-w-lg">
                    <blockquote className="text-2xl font-medium leading-relaxed drop-shadow-md">
                        "{login_text || defaultQuote}"
                    </blockquote>

                </div>

                {/* Footer */}
                <div className="relative z-10 text-sm opacity-80">
                    &copy; {new Date().getFullYear()} THI. All rights reserved.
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


                </div>
            </div>
        </div>
    );
}
