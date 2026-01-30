import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <div className="w-full min-h-screen flex items-center justify-center p-8 bg-gray-50">
            <Head title="Forgot Password" />

            <div className="w-full max-w-[400px] space-y-8">
                {/* Logo */}
                <div className="flex justify-center">
                    <Link href="/">
                        <img
                            src="/img/logo/logo-thi.svg"
                            alt="Logo"
                            className="h-12 w-auto"
                        />
                    </Link>
                </div>

                {/* Header */}
                <div className="text-center space-y-2">
                    <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                        <Mail className="h-6 w-6 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                        Forgot your password?
                    </h1>
                    <p className="text-sm text-gray-500 max-w-xs mx-auto">
                        No problem. Enter your email address and we'll send you a link to reset your password.
                    </p>
                </div>

                {/* Success Status */}
                {status && (
                    <div className="p-3 bg-green-50 text-green-600 text-sm rounded-md border border-green-100 text-center">
                        {status}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={submit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email address</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="name@example.com"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="h-11 bg-white border-gray-200 focus:bg-white transition-all"
                            required
                            autoFocus
                        />
                        {errors.email && (
                            <div className="text-sm text-red-500">{errors.email}</div>
                        )}
                    </div>

                    <Button
                        className="w-full h-11 text-base bg-primary hover:bg-primary/90 text-primary-foreground rounded-md transition-all duration-200"
                        disabled={processing}
                    >
                        {processing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Send Reset Link
                    </Button>
                </form>

                {/* Back to Login */}
                <div className="text-center">
                    <Link
                        href={route('login')}
                        className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-primary transition-colors"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to login
                    </Link>
                </div>
            </div>
        </div>
    );
}
