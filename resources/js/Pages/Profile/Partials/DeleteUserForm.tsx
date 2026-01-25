import { useForm } from '@inertiajs/react';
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

export default function DeleteUserForm({
    className = '',
}: {
    className?: string;
}) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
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

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser: FormEventHandler = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        clearErrors();
        reset();
    };

    return (
        <section className={`space-y-6 ${className}`}>
            <div className="p-4 rounded-lg bg-red-50 border border-red-100 flex gap-4">
                <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-800">
                    Once your account is deleted, all of its resources and data
                    will be permanently deleted. Please download any data or information
                    that you wish to retain before proceeding.
                </div>
            </div>

            <Button variant="destructive" onClick={confirmUserDeletion}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Account
            </Button>

            <AlertDialog open={confirmingUserDeletion} onOpenChange={setConfirmingUserDeletion}>
                <AlertDialogContent>
                    <form onSubmit={deleteUser}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
                                Please enter your password to confirm.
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
                        </div>

                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={closeModal} type="button">Cancel</AlertDialogCancel>
                            <Button
                                variant="destructive"
                                type="submit"
                                disabled={processing}
                                className="ml-2"
                            >
                                {processing ? 'Deleting...' : 'Permanently Delete Account'}
                            </Button>
                        </AlertDialogFooter>
                    </form>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}
