<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'role' => \App\Http\Middleware\CheckRole::class,
        ]);

        // Trust all proxies (Docker/Cloudflare/Nginx)
        $middleware->trustProxies(at: '*');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (\Illuminate\Session\TokenMismatchException $e, \Illuminate\Http\Request $request) {
            return redirect()->route('login')->with('error', 'Sesi Anda telah berakhir. Silakan login kembali.');
        });

        $exceptions->render(function (\Illuminate\Http\Exceptions\PostTooLargeException $e, \Illuminate\Http\Request $request) {
            return redirect($request->fullUrl() === $request->url() ? url()->previous() : $request->fullUrl())
                ->withInput()
                ->setStatusCode(303)
                ->with('error', 'File too large'); // Try session one more time but rely on query param below logic via HandleInertiaRequests if this fails

            // Actually, cleaner is just appending query param manually if session fails.
            // But let's simplify: return standard redirect to previous with query string.

            $previous = url()->previous();
            $query = parse_url($previous, PHP_URL_QUERY);
            $separator = $query ? '&' : '?';

            return redirect($previous.$separator.'error_code=upload_limit_exceeded')->setStatusCode(303);
        });
    })->create();
