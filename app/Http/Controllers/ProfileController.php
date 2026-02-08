<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Services\OtpService;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function __construct(
        protected OtpService $otpService
    ) {
    }

    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => session('status'),
            'sessions' => $this->sessions($request)->all(),
        ]);
    }

    /**
     * Get the current sessions.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Support\Collection
     */
    public function sessions(Request $request)
    {
        if (config('session.driver') !== 'database') {
            return collect();
        }

        return \Illuminate\Support\Facades\DB::table('sessions')
            ->where('user_id', $request->user()->getAuthIdentifier())
            ->orderBy('last_activity', 'desc')
            ->get()
            ->map(function ($session) use ($request) {
                $agent = $this->createAgent($session);

                return (object) [
                    'agent' => [
                        'is_desktop' => $agent->is_desktop,
                        'platform' => $agent->platform,
                        'browser' => $agent->browser,
                    ],
                    'ip_address' => $session->ip_address,
                    'is_current_device' => $session->id === $request->session()->getId(),
                    'last_active' => \Carbon\Carbon::createFromTimestamp($session->last_activity)->diffForHumans(),
                ];
            });
    }

    /**
     * Create a new agent instance from the given session.
     *
     * @param  mixed  $session
     * @return mixed
     */
    protected function createAgent($session)
    {
        $userAgent = $session->user_agent;
        $platform = 'Unknown Platform';
        $browser = 'Unknown Browser';

        if (preg_match('/windows|win32/i', $userAgent))
            $platform = 'Windows';
        elseif (preg_match('/macintosh|mac os x/i', $userAgent))
            $platform = 'macOS';
        elseif (preg_match('/linux/i', $userAgent))
            $platform = 'Linux';
        elseif (preg_match('/android/i', $userAgent))
            $platform = 'Android';
        elseif (preg_match('/iphone|ipad|ipod/i', $userAgent))
            $platform = 'iOS';

        if (preg_match('/MSIE/i', $userAgent) && !preg_match('/Opera/i', $userAgent))
            $browser = 'Internet Explorer';
        elseif (preg_match('/Firefox/i', $userAgent))
            $browser = 'Firefox';
        elseif (preg_match('/Edg/i', $userAgent))
            $browser = 'Edge'; // Checking Edge before Chrome as Edge UA contains Chrome
        elseif (preg_match('/Chrome/i', $userAgent))
            $browser = 'Chrome';
        elseif (preg_match('/Safari/i', $userAgent))
            $browser = 'Safari';
        elseif (preg_match('/Opera/i', $userAgent))
            $browser = 'Opera';

        return (object) [
            'platform' => $platform,
            'browser' => $browser,
            'is_desktop' => !preg_match('/android|iphone|ipad|ipod|mobile/i', $userAgent),
        ];
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        // Check if email is being changed
        if (isset($validated['email']) && $validated['email'] !== $user->email) {
            // Require OTP verification
            $request->validate([
                'otp_token' => 'required|string|size:6',
            ]);

            $verificationToken = $this->otpService->verify($user, $request->otp_token, 'email_change');

            if (!$verificationToken) {
                return back()->withErrors(['otp_token' => 'Invalid or expired verification code.']);
            }

            // Consume the token
            $this->otpService->consume($verificationToken);

            // Reset email verification status
            $user->email_verified_at = null;
        }

        try {
            if ($request->hasFile('avatar')) {
                $request->validate([
                    'avatar' => ['nullable', 'image', 'max:2048'],
                ]);

                $path = $request->file('avatar')->store('avatars', 'public');

                if ($user->avatar) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($user->avatar);
                }

                $validated['avatar'] = $path;

                \Illuminate\Support\Facades\Log::info('User Avatar Updated', [
                    'user_id' => $user->id,
                    'path' => $path
                ]);
            }

            $user->fill($validated);
            $user->save();

            \Illuminate\Support\Facades\Log::info('User Profile Updated', [
                'user_id' => $user->id,
                'updated_fields' => array_keys($validated)
            ]);
        } catch (\Exception $e) {
            // Skip logging for Validation errors (user input error)
            if (!$e instanceof \Illuminate\Validation\ValidationException) {
                \Illuminate\Support\Facades\Log::error('Profile Update Failed', [
                    'user_id' => $user->id,
                    'error' => $e->getMessage()
                ]);
            }
            throw $e;
        }

        return Redirect::route('profile.edit')->with('status', 'profile-updated');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
            'otp_token' => 'required|string|size:6',
        ]);

        $user = $request->user();

        // Verify OTP
        $verificationToken = $this->otpService->verify($user, $request->otp_token, 'delete_account');

        if (!$verificationToken) {
            return back()->withErrors(['otp_token' => 'Invalid or expired verification code.']);
        }

        // Consume the token
        $this->otpService->consume($verificationToken);

        Auth::logout();

        try {
            $user->delete();
            \Illuminate\Support\Facades\Log::info('User Account Deleted', ['user_id' => $user->id, 'email' => $user->email]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('User Deletion Failed', [
                'user_id' => $user->id,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}
