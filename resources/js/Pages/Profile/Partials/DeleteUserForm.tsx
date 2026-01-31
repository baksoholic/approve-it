import { useForm, usePage, router } from '@inertiajs/react';
import { FormEventHandler, useRef, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/Components/ui/alert-dialog";
import { AlertTriangle, Trash2 } from 'lucide-react';
import { OtpDialog } from '@/Components/OtpDialog';
import { PageProps } from '@/types';

interface DeleteUserFormProps {
    className?: string;
}

export default function DeleteUserForm({
    className = '',
}: DeleteUserFormProps) {
    const user = usePage<PageProps>().props.auth.user;
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const [showOtpDialog, setShowOtpDialog] = useState(false);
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
        otp_token: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const handlePasswordSubmit: FormEventHandler = (e) => {
        e.preventDefault();

        if (!data.password) {
            return;
        }

        // Close password dialog and show OTP dialog
        setConfirmingUserDeletion(false);
        setShowOtpDialog(true);
    };

    const handleOtpVerified = (token: string) => {
        // Use router.delete directly with complete data including OTP token
        router.delete(route('profile.destroy'), {
            data: {
                password: data.password,
                otp_token: token,
            },
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => {
                passwordInput.current?.focus();
                setConfirmingUserDeletion(true);
            },
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        setShowOtpDialog(false);
        clearErrors();
        reset();
    };

    return (
        <section className={`space-y-6 ${className}`}>
            <div className="p-4 rounded-lg bg-red-50 border border-red-100 flex gap-4">
                <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-800">
                    <p className="font-medium mb-1">Danger Zone</p>
                    Once your account is deleted, all of its resources and data
                    will be permanently deleted. This action requires verification via email OTP.
                </div>
            </div>

            <Button variant="destructive" onClick={confirmUserDeletion}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Account
            </Button>

            {/* Password Confirmation Dialog */}
            <AlertDialog open={confirmingUserDeletion} onOpenChange={setConfirmingUserDeletion}>
                <AlertDialogContent>
                    <form onSubmit={handlePasswordSubmit}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
                                <br /><br />
                                Please enter your password first, then verify with OTP.
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        <div className="my-6">
                            <Label htmlFor="password" title="Password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                name="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) =>
                                    setData('password', e.target.value)
                                }
                                className="mt-2 block w-full"
                                autoFocus
                                placeholder="Enter password to confirm"
                            />
                            {errors.password && (
                                <p className="text-sm font-medium text-destructive mt-2">{errors.password}</p>
                            )}
                            {errors.otp_token && (
                                <p className="text-sm font-medium text-destructive mt-2">{errors.otp_token}</p>
                            )}
                        </div>

                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={closeModal} type="button">Cancel</AlertDialogCancel>
                            <Button
                                variant="destructive"
                                type="submit"
                                disabled={processing || !data.password}
                                className="ml-2"
                            >
                                Continue to Verify
                            </Button>
                        </AlertDialogFooter>
                    </form>
                </AlertDialogContent>
            </AlertDialog>

            {/* OTP Dialog for Account Deletion */}
            <OtpDialog
                open={showOtpDialog}
                onOpenChange={(open) => {
                    setShowOtpDialog(open);
                    if (!open) {
                        // If OTP dialog is closed, go back to password dialog
                        setConfirmingUserDeletion(true);
                    }
                }}
                action="delete_account"
                onVerified={handleOtpVerified}
                email={user.email}
            />
        </section>
    );
}
