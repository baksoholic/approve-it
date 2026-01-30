<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\OtpService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class PasswordController extends Controller
{
    public function __construct(
        protected OtpService $otpService
    ) {
    }

    /**
     * Update the user's password.
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::defaults(), 'confirmed'],
            'otp_token' => 'required|string|size:6',
        ]);

        $user = $request->user();

        // Verify OTP
        $verificationToken = $this->otpService->verify($user, $request->otp_token, 'password_change');

        if (!$verificationToken) {
            return back()->withErrors(['otp_token' => 'Invalid or expired verification code.']);
        }

        // Consume the token
        $this->otpService->consume($verificationToken);

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('status', 'password-updated');
    }
}
