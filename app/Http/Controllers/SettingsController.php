<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SettingsController extends Controller
{
    /**
     * Display the settings form.
     */
    public function index()
    {
        $settings = Setting::all()->pluck('value', 'key');
        $defaultLoginText = "Streamline your document workflows with our powerful, automated approval system. Build, submit, and track in seconds.";

        return Inertia::render('Settings/Index', [
            'settings' => [
                'google_client_id' => $settings['google_client_id'] ?? '',
                'google_client_secret' => $settings['google_client_secret'] ?? '',
                'google_refresh_token' => $settings['google_refresh_token'] ?? '',
                'google_folder_id' => $settings['google_folder_id'] ?? '',
                'login_text' => $settings['login_text'] ?? $defaultLoginText,
                'login_background_image' => isset($settings['login_background_image']) ? \Illuminate\Support\Facades\Storage::url($settings['login_background_image']) : null,
            ],
        ]);
    }

    /**
     * Update settings.
     */
    public function update(Request $request)
    {
        $data = $request->validate([
            'google_client_id' => 'nullable|string',
            'google_client_secret' => 'nullable|string',
            'google_refresh_token' => 'nullable|string',
            'google_folder_id' => 'nullable|string',
            'login_text' => 'nullable|string',
            'login_background_image' => 'nullable|image|max:2048', // 2MB max
        ]);

        if ($request->hasFile('login_background_image')) {
            $path = $request->file('login_background_image')->store('login', 'public');
            Setting::updateOrCreate(['key' => 'login_background_image'], ['value' => $path]);
        }

        $fields = [
            'google_client_id',
            'google_client_secret',
            'google_refresh_token',
            'google_folder_id',
            'login_text'
        ];

        foreach ($fields as $key) {
            if ($request->has($key)) {
                Setting::updateOrCreate(
                    ['key' => $key],
                    ['value' => $request->input($key)]
                );
            }
        }

        return back()->with('success', 'Settings updated successfully.');
    }
}
