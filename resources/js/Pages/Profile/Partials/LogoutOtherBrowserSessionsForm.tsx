import { useRef, useState, FormEventHandler } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/Components/ui/dialog';
import { Laptop, Smartphone, Monitor } from 'lucide-react';
import { Session } from '@/types';
import { toast } from 'sonner';

export default function LogoutOtherBrowserSessionsForm({
    sessions,
    className = '',
}: {
    sessions: Session[];
    className?: string;
}) {
    const [confirmingLogout, setConfirmingLogout] = useState(false);
    const passwordInput = useRef<HTMLInputElement>(null);

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmLogout = () => {
        setConfirmingLogout(true);
        setTimeout(() => passwordInput.current?.focus(), 250);
    };

    const logoutOtherBrowserSessions: FormEventHandler = (e) => {
        e.preventDefault();

        destroy(route('other-browser-sessions.destroy'), {
            preserveScroll: true,
            onSuccess: () => {
                setConfirmingLogout(false);
                reset();
                toast.success('Other browser sessions have been logged out.');
            },
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingLogout(false);
        reset();
        clearErrors();
    };

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-gray-900">
                    Browser Sessions
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                    Manage and log out your active sessions on other browsers and
                    devices.
                </p>
            </header>

            <div className="mt-5 space-y-6">
                <p className="text-sm text-gray-600">
                    If necessary, you may log out of all of your other browser
                    sessions across all of your devices. Some of your recent
                    sessions are listed below; however, this list may not be
                    exhaustive. If you feel your account has been compromised,
                    you should also update your password.
                </p>

                {/* Session List */}
                {sessions.length > 0 && (
                    <div className="mt-5 space-y-6">
                        {sessions.map((session, i) => (
                            <div className="flex items-center" key={i}>
                                <div>
                                    {session.agent.is_desktop ? (
                                        <Monitor className="w-8 h-8 text-gray-500" />
                                    ) : (
                                        <Smartphone className="w-8 h-8 text-gray-500" />
                                    )}
                                </div>

                                <div className="ml-3">
                                    <div className="text-sm text-gray-600">
                                        {session.agent.platform ? session.agent.platform : 'Unknown'} -{' '}
                                        {session.agent.browser ? session.agent.browser : 'Unknown'}
                                    </div>

                                    <div className="text-xs text-gray-500">
                                        {session.ip_address},
                                        {session.is_current_device ? (
                                            <span className="text-green-500 font-semibold">
                                                {' '}This device
                                            </span>
                                        ) : (
                                            <span> Last active {session.last_active}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <Button onClick={confirmLogout}>
                        Log Out Other Browser Sessions
                    </Button>

                    <Dialog open={confirmingLogout} onOpenChange={setConfirmingLogout}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Log Out Other Browser Sessions</DialogTitle>
                                <DialogDescription>
                                    Please enter your password to confirm you would like to log out of your other browser sessions across all of your devices.
                                </DialogDescription>
                            </DialogHeader>

                            <form onSubmit={logoutOtherBrowserSessions} className="space-y-6">
                                <div className="grid gap-2">
                                    <Label htmlFor="password">Password</Label>
                                    <Input
                                        id="password"
                                        ref={passwordInput}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        type="password"
                                        placeholder="Password"
                                        autoFocus
                                    />
                                    {errors.password && (
                                        <p className="text-sm font-medium text-destructive">{errors.password}</p>
                                    )}
                                </div>

                                <DialogFooter>
                                    <Button variant="outline" type="button" onClick={closeModal}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        Log Out Other Browser Sessions
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>
        </section>
    );
}
