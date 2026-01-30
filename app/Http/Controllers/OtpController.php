<?php

namespace App\Http\Controllers;

use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class OtpController extends Controller
{
    // Daily OTP limit per user
    private const DAILY_OTP_LIMIT = 20;

    public function __construct(
        protected OtpService $otpService
    ) {
    }

    /**
     * Send OTP for a specific action.
     */
    public function send(Request $request): JsonResponse
    {
        $request->validate([
            'action' => 'required|string|in:email_change,password_change,delete_account',
            'payload' => 'nullable|array',
        ]);

        $user = $request->user();
        $dailyKey = 'otp-daily:' . $user->id;

        // Check daily limit (20 OTPs per day)
        if (RateLimiter::tooManyAttempts($dailyKey, self::DAILY_OTP_LIMIT)) {
            $seconds = RateLimiter::availableIn($dailyKey);
            $hours = ceil($seconds / 3600);

            return response()->json([
                'message' => "Daily OTP limit reached. Try again in {$hours} hour(s).",
            ], 429);
        }

        // Increment daily counter (decays in 24 hours)
        RateLimiter::hit($dailyKey, 60 * 60 * 24);

        $this->otpService->generate(
            $user,
            $request->action,
            $request->payload
        );

        $remaining = self::DAILY_OTP_LIMIT - RateLimiter::attempts($dailyKey);

        return response()->json([
            'message' => 'Verification code sent to your email.',
            'remaining_today' => $remaining,
        ]);
    }

    /**
     * Verify OTP code.
     */
    public function verify(Request $request): JsonResponse
    {
        $request->validate([
            'action' => 'required|string|in:email_change,password_change,delete_account',
            'token' => 'required|string|size:6',
        ]);

        $verificationToken = $this->otpService->verify(
            $request->user(),
            $request->token,
            $request->action
        );

        if (!$verificationToken) {
            return response()->json([
                'message' => 'Invalid or expired verification code.',
            ], 422);
        }

        return response()->json([
            'message' => 'Verification successful.',
            'verified' => true,
            'payload' => $verificationToken->payload,
        ]);
    }
}
