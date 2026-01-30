import { router, usePage } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';

import { Chrome, Link2, Unlink } from 'lucide-react';
import { toast } from 'sonner';
import { PageProps } from '@/types';

interface LinkedAccountsFormProps {
    className?: string;
}

export default function LinkedAccountsForm({ className = '' }: LinkedAccountsFormProps) {
    const { auth } = usePage<PageProps>().props;
    const isGoogleLinked = !!auth.user?.google_id;

    const handleLinkGoogle = () => {
        window.location.href = route('auth.google.link');
    };

    const handleUnlinkGoogle = () => {
        router.delete(route('auth.google.unlink'), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Google account unlinked successfully');
            },
            onError: (errors) => {
                toast.error(Object.values(errors)[0] as string || 'Failed to unlink Google account');
            },
        });
    };

    return (
        <section className={`space-y-4 ${className}`}>
            {/* Google Account */}
            <div className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-muted/30">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center border">
                        <Chrome className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                        <p className="font-medium">Google</p>
                        <p className="text-sm text-muted-foreground">
                            {isGoogleLinked ? 'Connected' : 'Not connected'}
                        </p>
                    </div>
                </div>

                {isGoogleLinked ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleUnlinkGoogle}
                        className="text-destructive hover:text-destructive"
                    >
                        <Unlink className="h-4 w-4 mr-2" />
                        Unlink
                    </Button>
                ) : (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleLinkGoogle}
                    >
                        <Link2 className="h-4 w-4 mr-2" />
                        Link Google
                    </Button>
                )}
            </div>
        </section>
    );
}
