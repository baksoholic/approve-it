<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Models\BrandingAsset;
use Illuminate\Http\Request;
use Inertia\Inertia;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Contracts\Encryption\DecryptException;

class SettingsController extends Controller
{
    /**
     * Display the settings form.
     */
    public function index()
    {
        $settings = Setting::all()->pluck('value', 'key');
        // Default text if not set
        $defaultLoginText = "Streamline your document workflows with our powerful, automated approval system. Build, submit, and track in seconds.";

        $brandingAssets = BrandingAsset::latest()->get()->map(function ($asset) {
            return [
                'id' => $asset->id,
                'image_url' => '/storage/' . $asset->image_path,
                // description is now unused/ignored
            ];
        });

        // Decrypt sensitive fields with fallback
        $sensitiveKeys = ['google_client_secret', 'google_refresh_token'];
        foreach ($sensitiveKeys as $key) {
            if (isset($settings[$key])) {
                try {
                    $settings[$key] = Crypt::decryptString($settings[$key]);
                } catch (DecryptException $e) {
                    // Value is likely plaintext (legacy), leave as is.
                }
            }
        }

        return Inertia::render('Settings/Index', [
            'settings' => [
                'google_client_id' => $settings['google_client_id'] ?? '',
                'google_client_secret' => $settings['google_client_secret'] ?? '',
                'google_refresh_token' => $settings['google_refresh_token'] ?? '',
                'google_folder_id' => $settings['google_folder_id'] ?? '',
                'login_text' => $settings['login_text'] ?? $defaultLoginText,
            ],
            'brandingAssets' => $brandingAssets,
        ]);
    }

    /**
     * Update settings.
     */
    public function update(Request $request)
    {
        $request->validate([
            'google_client_id' => 'nullable|string',
            'google_client_secret' => 'nullable|string',
            'google_refresh_token' => 'nullable|string',
            'google_folder_id' => 'nullable|string',
            'login_text' => 'nullable|string',
        ]);

        $fields = [
            'google_client_id',
            'google_client_secret',
            'google_refresh_token',
            'google_folder_id',
            'login_text',
        ];

        $encryptedFields = ['google_client_secret', 'google_refresh_token'];

        foreach ($fields as $key) {
            if ($request->has($key)) {
                $value = $request->input($key);

                // Encrypt sensitive fields if not empty
                if (in_array($key, $encryptedFields) && !empty($value)) {
                    $value = Crypt::encryptString($value);
                }

                Setting::updateOrCreate(
                    ['key' => $key],
                    ['value' => $value]
                );
            }
        }

        return back()->with('success', 'Settings updated successfully.');
    }

    /**
     * Store a new branding asset.
     */
    public function storeAsset(Request $request)
    {
        $request->validate([
            'image' => 'required|image|max:2048', // 2MB max
            // description is no longer required or stored
        ]);

        $path = $request->file('image')->store('branding', 'public');

        BrandingAsset::create([
            'image_path' => $path,
            'description' => null, // We stop using this
        ]);

        return back()->with('success', 'Branding asset added successfully.');
    }

    /**
     * Delete a branding asset.
     */
    public function destroyAsset($id)
    {
        $asset = BrandingAsset::findOrFail($id);

        // Delete file from storage
        if ($asset->image_path) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($asset->image_path);
        }

        $asset->delete();

        return back()->with('success', 'Branding asset deleted successfully.');
    }
}
