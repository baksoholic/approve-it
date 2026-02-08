<?php

namespace App\Services;

use App\Models\User;
use App\Models\VerificationToken;
use App\Notifications\OtpNotification;
use Carbon\Carbon;

class OtpService
{
    /**
     * OTP expiry time in minutes.
     */
    public const EXPIRY_MINUTES = 10;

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
     * Verify OTP token.
     */
    public function verify(User $user, string $token, string $action): ?VerificationToken
    {
        $record = VerificationToken::where('user_id', $user->id)
            ->where('token', $token)
            ->where('action', $action)
            ->first();

        if (!$record || $record->isExpired()) {
            return null;
        }

        return $record;
    }

    /**
     * Consume (delete) a token after use.
     */
    public function consume(VerificationToken $token): void
    {
        $token->delete();
    }
}
