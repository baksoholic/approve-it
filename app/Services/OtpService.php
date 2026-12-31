<?php

namespace App\Services;

use App\Models\User;
use App\Models\VerificationToken;
use App\Notifications\OtpNotification;
use Carbon\Carbon;
use Illuminate\Support\Facades\RateLimiter;

class OtpService
{
    /**
     * OTP expiry time in minutes.
     */
    public const EXPIRY_MINUTES = 10;

    /**
     * Maximum failed verification attempts before invalidating active OTPs.
     */
    public const MAX_VERIFY_ATTEMPTS = 5;

    /**
     * Generate and send OTP to user.
     */
    public function generate(User $user, string $action, ?array $payload = null): string
    {
        // Delete any existing tokens for this user and action
        VerificationToken::where('user_id', $user->id)
            ->where('action', $action)
            ->delete();

        // Generate 6-digit OTP
        $token = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        RateLimiter::clear($this->verifyThrottleKey($user->id, $action));

        // Store token
        VerificationToken::create([
            'user_id' => $user->id,
            'token' => $token,
            'action' => $action,
            'payload' => $payload,
            'expires_at' => Carbon::now()->addMinutes(self::EXPIRY_MINUTES),
        ]);

        // Send notification
        try {
            $user->notify(new OtpNotification($token, $action));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('OtpService: Failed to send notification.', [
                'user_id' => $user->id,
                'action' => $action,
                'error' => $e->getMessage()
            ]);
            // Re-throw so the user knows it failed
            throw $e;
        }

        return $token;
    }

    /**
     * Verify OTP token with brute-force attempt locking.
     */
    public function verify(User $user, string $token, string $action): ?VerificationToken
    {
        $throttleKey = $this->verifyThrottleKey($user->id, $action);

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_VERIFY_ATTEMPTS)) {
            VerificationToken::where('user_id', $user->id)
                ->where('action', $action)
                ->delete();

            return null;
        }

        $record = VerificationToken::where('user_id', $user->id)
            ->where('action', $action)
            ->first();

        if (! $record || $record->isExpired()) {
            RateLimiter::hit($throttleKey, self::EXPIRY_MINUTES * 60);

            return null;
        }

        if (! hash_equals((string) $record->token, (string) $token)) {
            RateLimiter::hit($throttleKey, self::EXPIRY_MINUTES * 60);

            if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_VERIFY_ATTEMPTS)) {
                VerificationToken::where('user_id', $user->id)
                    ->where('action', $action)
                    ->delete();
            }

            return null;
        }

        RateLimiter::clear($throttleKey);

        return $record;
    }

    /**
     * Consume (delete) a token after use.
     */
    public function consume(VerificationToken $token): void
    {
        RateLimiter::clear($this->verifyThrottleKey($token->user_id, $token->action));
        $token->delete();
    }

    private function verifyThrottleKey(int $userId, string $action): string
    {
        return "otp-verify:{$userId}:{$action}";
    }
}
