import { useForm } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Transition } from '@headlessui/react';
import { CheckCircle2, KeyRound } from 'lucide-react';

export default function UpdatePasswordForm({
    className = '',
}: {
    className?: string;
}) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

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
    });

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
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

    const isComplete = data.current_password && data.password && data.password_confirmation;

    return (
        <section className={className}>
            <form onSubmit={updatePassword} className="space-y-6">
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
                        className="max-w-md"
                        autoComplete="new-password"
                    />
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
                        className="max-w-md"
                        autoComplete="new-password"
                    />
                    {errors.password_confirmation && (
                        <p className="text-sm font-medium text-destructive">{errors.password_confirmation}</p>
                    )}
                </div>

                <div className="flex items-center gap-4 pt-2">
                    <Button disabled={processing || !isComplete}>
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
        </section>
    );
}
