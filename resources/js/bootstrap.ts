import axios from 'axios';

window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

// Import and configure Laravel Echo for real-time WebSocket
import echo from './echo';

// Set Echo instance globally for debugging
(window as any).echo = echo;
