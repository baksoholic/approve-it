<?php

namespace App\Http\Controllers;

use App\Models\BrandingAsset;
use App\Models\Setting;
use App\Services\MailConfigService;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class SettingsController extends Controller
{
    /**
     * Display the settings form.
     */
    public function index(MailConfigService $mailConfigService)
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

        $smtpSettings = $mailConfigService->getSettings(true);

        return Inertia::render('Settings/Index', [
            'settings' => [
                'google_client_id' => $settings['google_client_id'] ?? '',
                'google_client_secret' => $settings['google_client_secret'] ?? '',
                'google_refresh_token' => $settings['google_refresh_token'] ?? '',
                'google_folder_id' => $settings['google_folder_id'] ?? '',
                'login_text' => $settings['login_text'] ?? $defaultLoginText,
                ...$smtpSettings,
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
            'smtp_enabled' => 'nullable|boolean',
            'smtp_host' => 'nullable|string|max:255',
            'smtp_port' => 'nullable|integer|min:1|max:65535',
            'smtp_username' => 'nullable|string|max:255',
            'smtp_password' => 'nullable|string|max:500',
            'smtp_encryption' => 'nullable|in:tls,ssl,none',
            'smtp_from_address' => 'nullable|email|max:255',
            'smtp_from_name' => 'nullable|string|max:255',
            'smtp_reply_to' => 'nullable|email|max:255',
            'smtp_footer_text' => 'nullable|string|max:255',
            'smtp_notify_approvers' => 'nullable|boolean',
            'smtp_notify_submitter_final' => 'nullable|boolean',
        ]);

        $fields = [
            'google_client_id',
            'google_client_secret',
            'google_refresh_token',
            'google_folder_id',
            'login_text',
            'smtp_enabled',
            'smtp_host',
            'smtp_port',
            'smtp_username',
            'smtp_password',
            'smtp_encryption',
            'smtp_from_address',
            'smtp_from_name',
            'smtp_reply_to',
            'smtp_footer_text',
            'smtp_notify_approvers',
            'smtp_notify_submitter_final',
        ];

        $encryptedFields = ['google_client_secret', 'google_refresh_token', 'smtp_password'];
        $booleanFields = ['smtp_enabled', 'smtp_notify_approvers', 'smtp_notify_submitter_final'];

        foreach ($fields as $key) {
            if ($request->has($key)) {
                $value = $request->input($key);

                if (in_array($key, $booleanFields, true)) {
                    $value = filter_var($value, FILTER_VALIDATE_BOOLEAN) ? '1' : '0';
                } elseif (in_array($key, $encryptedFields, true) && ! empty($value)) {
                    $value = Crypt::encryptString((string) $value);
                }

                Setting::updateOrCreate(
                    ['key' => $key],
                    ['value' => $value]
                );
            }
        }

        Cache::forget(MailConfigService::CACHE_KEY);

        return back()->with('success', 'Settings updated successfully.');
    }

    /**
     * Send a test email using submitted or saved SMTP configuration.
     */
    public function testSmtp(Request $request, MailConfigService $mailConfigService)
    {
        $validated = $request->validate([
            'test_email' => 'required|email',
            'smtp_host' => 'nullable|string|max:255',
            'smtp_port' => 'nullable|integer|min:1|max:65535',
            'smtp_username' => 'nullable|string|max:255',
            'smtp_password' => 'nullable|string|max:500',
            'smtp_encryption' => 'nullable|in:tls,ssl,none',
            'smtp_from_address' => 'nullable|email|max:255',
            'smtp_from_name' => 'nullable|string|max:255',
            'smtp_reply_to' => 'nullable|email|max:255',
            'smtp_footer_text' => 'nullable|string|max:255',
        ]);

        try {
            $mailConfigService->sendTestEmail($validated['test_email'], [
                'smtp_host' => $validated['smtp_host'] ?? '',
                'smtp_port' => $validated['smtp_port'] ?? 587,
                'smtp_username' => $validated['smtp_username'] ?? '',
                'smtp_password' => $validated['smtp_password'] ?? '',
                'smtp_encryption' => $validated['smtp_encryption'] ?? 'tls',
                'smtp_from_address' => $validated['smtp_from_address'] ?? '',
                'smtp_from_name' => $validated['smtp_from_name'] ?? config('app.name', 'ApproveIt'),
                'smtp_reply_to' => $validated['smtp_reply_to'] ?? '',
                'smtp_footer_text' => $validated['smtp_footer_text'] ?? '',
            ]);

            return back()->with('success', "Email uji coba berhasil dikirim ke {$validated['test_email']}.");
        } catch (\Throwable $e) {
            Log::error('SMTP Test Failed', ['error' => $e->getMessage()]);

            return back()->with('error', 'Gagal mengirim email uji coba: '.$e->getMessage());
        }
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
