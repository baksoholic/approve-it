import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Loader2, Mail, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

interface OtpDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    action: 'email_change' | 'password_change' | 'delete_account';
    payload?: Record<string, unknown>;
    onVerified: (token: string) => void;
    email?: string;
}

export function OtpDialog({
    open,
    onOpenChange,
    action,
    payload,
    onVerified,
    email,
}: OtpDialogProps) {
    const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cooldown, setCooldown] = useState(0);
    const [sent, setSent] = useState(false);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    const actionLabels = {
        email_change: 'Email Change',
        password_change: 'Password Change',
        delete_account: 'Account Deletion',
    };

    // Helper to get/set cooldown from localStorage
    const getCooldownKey = () => `otp-cooldown-${action}`;

    const getRemainingCooldown = (): number => {
        const stored = localStorage.getItem(getCooldownKey());
        if (!stored) return 0;
        const expiresAt = parseInt(stored, 10);
        const remaining = Math.ceil((expiresAt - Date.now()) / 1000);
        return remaining > 0 ? remaining : 0;
    };

    const setCooldownWithStorage = (seconds: number) => {
        const expiresAt = Date.now() + seconds * 1000;
        localStorage.setItem(getCooldownKey(), expiresAt.toString());
        setCooldown(seconds);
    };

    // Initialize cooldown from localStorage on open
    useEffect(() => {
        if (open) {
            const remaining = getRemainingCooldown();
            setCooldown(remaining);

            // If no cooldown and not sent yet, auto-send
            if (remaining === 0 && !sent) {
                handleSendOtp();
            } else if (remaining > 0) {
                // OTP was already sent, mark as sent
                setSent(true);
            }
        }
        if (!open) {
            // Reset UI state when dialog closes (but NOT cooldown)
            setOtp(['', '', '', '', '', '']);
            setError(null);
            setSent(false);
        }
    }, [open]);

    // Cooldown timer (ticks every second)
    useEffect(() => {
        if (cooldown > 0) {
            const timer = setTimeout(() => {
                setCooldown(prev => prev - 1);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [cooldown]);

    const handleSendOtp = async () => {
        // Check if still in cooldown (from localStorage)
        const remaining = getRemainingCooldown();
        if (remaining > 0) {
            setCooldown(remaining);
            setSent(true);
            return;
        }

        setSending(true);
        setError(null);

        try {
            await axios.post(route('otp.send'), { action, payload });

            setSent(true);
            setCooldownWithStorage(60); // 60 seconds cooldown, saved to localStorage
            toast.success('Verification code sent to your email');

            // Focus first input
            setTimeout(() => inputRefs.current[0]?.focus(), 100);
        } catch (err) {
            setError('Failed to send verification code. Please try again.');
            toast.error('Failed to send verification code');
        } finally {
            setSending(false);
        }
    };

    const handleInputChange = (index: number, value: string) => {
        // Only allow digits
        if (value && !/^\d$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        setError(null);

        // Auto-focus next input
        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }

        // Auto-submit when all digits are entered
        if (value && index === 5 && newOtp.every(d => d !== '')) {
            handleVerify(newOtp.join(''));
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);

        if (pastedData.length === 6) {
            const newOtp = pastedData.split('');
            setOtp(newOtp);
            handleVerify(pastedData);
        }
    };

    const handleVerify = async (token: string) => {
        setLoading(true);
        setError(null);

        try {
            await axios.post(route('otp.verify'), { action, token });

            onVerified(token);
            onOpenChange(false);
        } catch (err: unknown) {
            const axiosError = err as { response?: { data?: { message?: string } } };
            setError(axiosError.response?.data?.message || 'Invalid verification code');
            setOtp(['', '', '', '', '', '']);
            inputRefs.current[0]?.focus();
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                        <Mail className="h-6 w-6 text-primary" />
                    </div>
                    <DialogTitle className="text-center">
                        Verify {actionLabels[action]}
                    </DialogTitle>
                    <DialogDescription className="text-center">
                        {sent ? (
                            <>
                                We've sent a 6-digit code to{' '}
                                <span className="font-medium text-foreground">{email}</span>.
                                <br />
                                Enter it below to continue.
                            </>
                        ) : (
                            'Sending verification code...'
                        )}
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4">
                    {/* OTP Input */}
                    <div className="flex justify-center gap-2">
                        {otp.map((digit, index) => (
                            <Input
                                key={index}
                                ref={el => inputRefs.current[index] = el}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={(e) => handleInputChange(index, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(index, e)}
                                onPaste={handlePaste}
                                disabled={loading || sending}
                                className={`w-12 h-14 text-center text-2xl font-semibold ${error ? 'border-destructive' : ''
                                    }`}
                            />
                        ))}
                    </div>

                    {/* Error message */}
                    {error && (
                        <p className="text-sm text-destructive text-center mt-3">{error}</p>
                    )}

                    {/* Resend button */}
                    <div className="text-center mt-4">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleSendOtp}
                            disabled={sending || cooldown > 0}
                            className="text-muted-foreground"
                        >
                            {sending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Sending...
                                </>
                            ) : cooldown > 0 ? (
                                <>
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    Resend in {cooldown}s
                                </>
                            ) : (
                                <>
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    Resend code
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                <DialogFooter className="sm:justify-center">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={loading}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => handleVerify(otp.join(''))}
                        disabled={loading || otp.some(d => d === '')}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Verifying...
                            </>
                        ) : (
                            'Verify'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
