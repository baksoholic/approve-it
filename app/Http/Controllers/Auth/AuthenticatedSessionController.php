<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response
    {
        // Randomly select one branding asset (Image Only now)
        $branding = \App\Models\BrandingAsset::inRandomOrder()->first();

        // Fetch Global Login Text
        $loginText = \App\Models\Setting::where('key', 'login_text')->value('value');

        // Fallback for BG if no assets exist (Settings migration moved old one, but just in case)
        $settingsBg = \App\Models\Setting::where('key', 'login_background_image')->value('value');

        $loginBg = $branding
            ? '/storage/' . $branding->image_path
            : ($settingsBg ? '/storage/' . $settingsBg : null);

        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
            'login_text' => $loginText,
            'login_bg' => $loginBg,
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        \Illuminate\Support\Facades\Log::info("User Logged In", [
            'user_id' => Auth::id(),
            'email' => $request->email,
            'ip' => $request->ip()
        ]);

        return redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect('/');
    }
}
