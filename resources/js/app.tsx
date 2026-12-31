import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

const envAppName = import.meta.env.VITE_APP_NAME;
const appName = !envAppName || envAppName === 'Laravel' || envAppName === 'ApproveIt'
    ? 'THI-Approval System'
    : envAppName;

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#826f4f', // Brand Gold
        showSpinner: true,
    },
});
