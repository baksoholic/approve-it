import { useForm, usePage, router } from '@inertiajs/react';
import { FormEventHandler, useRef, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Transition } from '@headlessui/react';
import { CheckCircle2, KeyRound, AlertCircle } from 'lucide-react';
import { OtpDialog } from '@/Components/OtpDialog';
import { PageProps } from '@/types';

export default function UpdatePasswordForm({
    className = '',
}: {
    className?: string;
}) {
    const user = usePage<PageProps>().props.auth.user;
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);
    const [showOtpDialog, setShowOtpDialog] = useState(false);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
        otp_token: '',
    });

    const handleSubmit: FormEventHandler = (e) => {
        e.preventDefault();

        // Validate form first, then show OTP dialog
        if (!data.current_password || !data.password || !data.password_confirmation) {
            return;
        }

        setShowOtpDialog(true);
    };

    const handleOtpVerified = (token: string) => {
        // Use router.put directly with complete data including OTP token
        router.put(route('password.update'), {
            current_password: data.current_password,
            password: data.password,
            password_confirmation: data.password_confirmation,
            otp_token: token,
        }, {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    const isPasswordValid = data.password.length === 0 || /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(data.password);
    const isPasswordMatch = data.password_confirmation.length === 0 || data.password === data.password_confirmation;
    const isFormValid = data.current_password && data.password && data.password_confirmation && isPasswordValid && isPasswordMatch && data.password.length > 0;

    return (
        <section className={className}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid gap-2">
                    <Label htmlFor="current_password">Current Password</Label>
                    <Input
                        id="current_password"
                        ref={currentPasswordInput}
                        value={data.current_password}
                        onChange={(e) =>
                            setData('current_password', e.target.value)
                        }
                        type="password"
                        className="max-w-md"
                        autoComplete="current-password"
                    />
                    {errors.current_password && (
                        <p className="text-sm font-medium text-destructive">{errors.current_password}</p>
                    )}
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="password">New Password</Label>
                    <Input
                        id="password"
                        ref={passwordInput}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        type="password"
                        className={`max-w-md ${!isPasswordValid ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                        autoComplete="new-password"
                    />
                    {!isPasswordValid && (
                        <p className="text-xs text-red-500">
                            Password must be at least 8 characters, include uppercase, lowercase, number, and symbol.
                        </p>
                    )}
                    {errors.password && (
                        <p className="text-sm font-medium text-destructive">{errors.password}</p>
                    )}
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="password_confirmation">Confirm Password</Label>
                    <Input
                        id="password_confirmation"
                        value={data.password_confirmation}
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                        type="password"
                        className={`max-w-md ${!isPasswordMatch ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                        autoComplete="new-password"
                    />
                    {!isPasswordMatch && (
                        <p className="text-xs text-red-500">
                            Passwords do not match.
                        </p>
                    )}
                    {errors.password_confirmation && (
                        <p className="text-sm font-medium text-destructive">{errors.password_confirmation}</p>
                    )}
                </div>

                {errors.otp_token && (
                    <p className="text-sm font-medium text-destructive">{errors.otp_token}</p>
                )}

                <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                    <p className="text-sm text-blue-700 flex items-center gap-1.5">
                        <AlertCircle className="h-4 w-4" />
                        Changing your password requires verification via OTP sent to your email.
                    </p>
                </div>

                <div className="flex items-center gap-4 pt-2">
                    <Button disabled={processing || !isFormValid}>
                        <KeyRound className="h-4 w-4 mr-2" />
                        Update Password
                    </Button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out duration-300"
                        enterFrom="opacity-0 translate-x-1"
                        leave="transition ease-in-out duration-300"
                        leaveTo="opacity-0 -translate-x-1"
                    >
                        <div className="flex items-center gap-1.5 text-sm text-success-text font-medium bg-success/10 px-3 py-1 rounded-full">
                            <CheckCircle2 className="h-4 w-4" />
                            Password Updated.
                        </div>
                    </Transition>
                </div>
            </form>

            {/* OTP Dialog for Password Change */}
            <OtpDialog
                open={showOtpDialog}
                onOpenChange={setShowOtpDialog}
                action="password_change"
                onVerified={handleOtpVerified}
                email={user.email}
            />
        </section>
    );
}
