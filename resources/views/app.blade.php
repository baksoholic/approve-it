<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    @php
        $configuredAppName = config('app.name');
        $displayAppName = (!$configuredAppName || in_array($configuredAppName, ['Laravel', 'ApproveIt'], true))
            ? 'THI-Approval System'
            : $configuredAppName;
    @endphp
    <title inertia>{{ $displayAppName }}</title>

    <!-- Web Icon (Favicon) -->
    <link rel="icon" type="image/svg+xml" href="/img/logo/logo-thi-white.svg">
    <link rel="apple-touch-icon" href="/img/logo/logo2.png">

    <!-- DNS Prefetch for external resources -->
    <link rel="dns-prefetch" href="https://fonts.bunny.net">

    <!-- Preconnect to font server -->
    <link rel="preconnect" href="https://fonts.bunny.net" crossorigin>

    <!-- Preload critical font -->
    <link rel="preload" href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" as="style"
        onload="this.onload=null;this.rel='stylesheet'">
    <noscript>
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet">
    </noscript>

    <!-- Scripts -->
    @routes
    @viteReactRefresh
    @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
    @inertiaHead
</head>

<body class="font-sans antialiased">
    @inertia
</body>

</html>