import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [
        laravel({
            input: 'resources/js/app.tsx',
            refresh: true,
        }),
        react(),
    ],
    build: {
        // Optimize chunk size
        chunkSizeWarningLimit: 500,
        rollupOptions: {
            output: {
                manualChunks: {
                    // Vendor chunks - React core
                    'react-vendor': ['react', 'react-dom'],
                    // Inertia
                    'inertia': ['@inertiajs/react'],
                    // Radix UI components (heavy)
                    'radix-ui': [
                        '@radix-ui/react-dialog',
                        '@radix-ui/react-dropdown-menu',
                        '@radix-ui/react-select',
                        '@radix-ui/react-tabs',
                        '@radix-ui/react-tooltip',
                        '@radix-ui/react-alert-dialog',
                        '@radix-ui/react-collapsible',
                        '@radix-ui/react-scroll-area',
                    ],
                    // UI utilities
                    'ui-utils': [
                        'clsx',
                        'tailwind-merge',
                        'class-variance-authority',
                        'lucide-react',
                    ],
                    // DnD kit (form builder)
                    'dnd-kit': [
                        '@dnd-kit/core',
                        '@dnd-kit/sortable',
                        '@dnd-kit/utilities',
                    ],
                },
            },
        },
        // Enable source maps for debugging (optional, disable in production for smaller builds)
        sourcemap: false,
        // Minify options
        minify: 'esbuild',
        target: 'es2020',
    },
    // Optimize dependencies
    optimizeDeps: {
        include: [
            'react',
            'react-dom',
            '@inertiajs/react',
            'clsx',
            'tailwind-merge',
        ],
    },
    // Fix ENOSPC: Exclude heavy directories from file watching
    server: {
        watch: {
            ignored: [
                '**/vendor/**',
                '**/node_modules/**',
                '**/.git/**',
                '**/storage/**',
                '**/bootstrap/cache/**',
            ],
        },
    },
});
