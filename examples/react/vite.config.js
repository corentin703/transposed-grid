import react from '@vitejs/plugin-react';

// One cache per example: servers started side by side would otherwise overwrite each other's.
export default { cacheDir: '../../node_modules/.vite/react', plugins: [react()] };
