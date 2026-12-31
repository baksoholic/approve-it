<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;

class SocialiteController extends Controller
{
    /**
     * Redirect to Google OAuth consent screen.
     */
    public function redirectToGoogle(): RedirectResponse
    {
        return Socialite::driver('google')->redirect();
    }

    /**
     * Handle callback from Google OAuth.
     */
    public function handleGoogleCallback(): RedirectResponse
    {
        try {
            /** @var \Laravel\Socialite\Two\User $googleUser */
            $googleUser = Socialite::driver('google')->user();
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Socialite authentication error: ' . $e->getMessage());
            return redirect()->route('login')
                ->with('error', 'Failed to authenticate with Google. Please try again.');
        }

        // Check if user is already logged in (linking account)
        if (Auth::check()) {
            return $this->linkGoogleAccount($googleUser);
        }

        // Try to login with Google
        return $this->loginWithGoogle($googleUser);
    }

    /**
     * Link Google account to currently logged in user.
     */
    private function linkGoogleAccount($googleUser): RedirectResponse
    {
        $user = Auth::user();

        // Check if this Google account is already linked to another user
        $existingUser = User::where('google_id', $googleUser->getId())->first();
        if ($existingUser && $existingUser->id !== $user->id) {
            return redirect()->route('profile.edit')
                ->with('error', 'This Google account is already linked to another user.');
        }

        // Link the Google account
        $user->update(['google_id' => $googleUser->getId()]);

        return redirect()->route('profile.edit')
            ->with('status', 'google-linked');
    }

    /**
     * Login user with Google account.
     */
    private function loginWithGoogle($googleUser): RedirectResponse
    {
        // First, try to find user by google_id
        $user = User::where('google_id', $googleUser->getId())->first();

        if ($user) {
            Auth::login($user, true);
            request()->session()->regenerate();

            return redirect()->intended(route('dashboard'));
        }

        // Only auto-link by email if Google confirms the email address is verified
        $rawGoogleUser = $googleUser->user ?? [];
        $isEmailVerified = filter_var(
            $rawGoogleUser['email_verified'] ?? ($rawGoogleUser['verified_email'] ?? false),
            FILTER_VALIDATE_BOOLEAN
        );

        if (! $isEmailVerified) {
            return redirect()->route('login')
                ->with('error', 'Email Google Anda belum terverifikasi. Gunakan email yang sudah terverifikasi.');
        }

        // Then, try to find user by email (for first-time Google login)
        $user = User::where('email', $googleUser->getEmail())->first();

        if ($user) {
            $updates = ['google_id' => $googleUser->getId()];
            if ($user->email_verified_at === null) {
                $updates['email_verified_at'] = now();
            }
            $user->update($updates);

            Auth::login($user, true);
            request()->session()->regenerate();

            return redirect()->intended(route('dashboard'));
        }

        // User not found - registration not allowed
        return redirect()->route('login')
            ->with('error', 'No account found with this email. Please contact administrator to create an account.');
    }

    /**
     * Unlink Google account from current user.
     */
    public function unlinkGoogle(): RedirectResponse
    {
        $user = Auth::user();

        // Check if user has password set (can't unlink if it's only auth method)
        if (empty($user->password)) {
            return redirect()->route('profile.edit')
                ->with('error', 'Cannot unlink Google account. Please set a password first.');
        }

        $user->update(['google_id' => null]);

        return redirect()->route('profile.edit')
            ->with('status', 'google-unlinked');
    }
}
