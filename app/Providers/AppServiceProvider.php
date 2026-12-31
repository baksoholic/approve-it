<?php

namespace App\Providers;

use App\Listeners\ClearNotificationCacheListener;
use App\Models\Setting;
use App\Observers\SettingObserver;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Register Setting observer to clear cache when Google Drive settings change
        Setting::observe(SettingObserver::class);

        // Register notification listener to clear cache when new notifications are sent
        Event::listen(NotificationSent::class, ClearNotificationCacheListener::class);

        if ($this->app->environment('production')) {
            \Illuminate\Support\Facades\URL::forceScheme('https');
        }

        Vite::prefetch(concurrency: 3);

        // Enforce strict password rules globally
        \Illuminate\Validation\Rules\Password::defaults(function () {
            return \Illuminate\Validation\Rules\Password::min(8)
                ->mixedCase()
                ->numbers()
                ->symbols()
                ->uncompromised();
        });

        try {
            if (\Illuminate\Support\Facades\Schema::hasTable('settings')) {
                $settings = \App\Models\Setting::all()->pluck('value', 'key');

                // Google Drive filesystem config
                if (isset($settings['google_client_id'])) {
                    config(['filesystems.disks.google.clientId' => $settings['google_client_id']]);
                    // Also configure Socialite Google OAuth
                    config(['services.google.client_id' => $settings['google_client_id']]);
                }
                if (isset($settings['google_client_secret'])) {
                    try {
                        $secret = \Illuminate\Support\Facades\Crypt::decryptString($settings['google_client_secret']);
                    } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                        $secret = $settings['google_client_secret'];
                    }
                    config(['filesystems.disks.google.clientSecret' => $secret]);
                    // Also configure Socialite Google OAuth
                    config(['services.google.client_secret' => $secret]);
                }
                if (isset($settings['google_refresh_token'])) {
                    try {
                        $token = \Illuminate\Support\Facades\Crypt::decryptString($settings['google_refresh_token']);
                    } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                        $token = $settings['google_refresh_token'];
                    }
                    config(['filesystems.disks.google.refreshToken' => $token]);
                }
                if (isset($settings['google_folder_id'])) {
                    config(['filesystems.disks.google.folderId' => $settings['google_folder_id']]);
                }

                // Socialite redirect URI (fallback to callback URL if not set in config/env)
                if (empty(config('services.google.redirect'))) {
                    config(['services.google.redirect' => url('/auth/google/callback')]);
                }

                // Apply SMTP settings from database if enabled
                app(\App\Services\MailConfigService::class)->applyConfig();
            }
        } catch (\Exception $e) {
            // Database might not be ready or configured, skip dynamic settings
        }

        try {
            \Illuminate\Support\Facades\Storage::extend('google', function ($app, $config) {
                $options = [];

                if (! empty($config['teamDriveId'] ?? null)) {
                    $options['teamDriveId'] = $config['teamDriveId'];
                }

                $client = new \Google\Client;
                $client->setClientId($config['clientId']);
                $client->setClientSecret($config['clientSecret']);
                $client->refreshToken($config['refreshToken']);

                $service = new \Google\Service\Drive($client);

                $rootPrefix = null; // Let adapter decide root based on options
                if (! empty($config['folderId'])) {
                    $options['sharedFolderId'] = $config['folderId'];
                }

                $adapter = new \Masbug\Flysystem\GoogleDriveAdapter($service, $rootPrefix, $options);
                $driver = new \League\Flysystem\Filesystem($adapter);

                return new \Illuminate\Filesystem\FilesystemAdapter($driver, $adapter, $config);
            });
        } catch (\Exception $e) {
            // Check if class exists to avoid crash if deps missing during build
            if (class_exists(\Masbug\Flysystem\GoogleDriveAdapter::class)) {
                // throw $e;
            }
        }
    }
}
