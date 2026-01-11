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

        return Inertia::render('Settings/Index', [
            'settings' => [
                'google_client_id' => $settings['google_client_id'] ?? '',
                'google_client_secret' => $settings['google_client_secret'] ?? '',
                'google_refresh_token' => $settings['google_refresh_token'] ?? '',
                'google_folder_id' => $settings['google_folder_id'] ?? '',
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
        ]);

        foreach ($data as $key => $value) {
            Setting::updateOrCreate(
                ['key' => $key],
                ['value' => $value]
            );
        }

        return back()->with('success', 'Settings updated successfully.');
    }
}
