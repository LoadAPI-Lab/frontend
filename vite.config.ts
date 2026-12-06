import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig } from 'vite';

const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:3001';

const contentSecurityPolicy = /Content-Security-Policy "([^"]+)"/.exec(
    readFileSync(new URL('docker/nginx/security-headers.conf', import.meta.url), 'utf8'),
)?.[1];

export default defineConfig({
    plugins: [
        tanstackRouter({ target: 'react', autoCodeSplitting: true }),
        babel({ presets: [reactCompilerPreset()] }),
        react(),
        tailwindcss(),
        process.env.ANALYZE
            ? visualizer({ filename: 'stats.html', gzipSize: true, open: true })
            : null,
    ],
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    optimizeDeps: {
        include: [
            '@base-ui/react/alert-dialog',
            '@base-ui/react/autocomplete',
            '@base-ui/react/dialog',
            '@base-ui/react/field',
            '@base-ui/react/input',
            '@base-ui/react/menu',
            '@base-ui/react/number-field',
            '@base-ui/react/select',
            '@base-ui/react/tabs',
            '@base-ui/react/toast',
            '@base-ui/react/toggle',
            '@base-ui/react/toggle-group',
            '@base-ui/react/tooltip',
            '@codemirror/autocomplete',
            '@codemirror/commands',
            '@codemirror/lang-json',
            '@codemirror/language',
            '@codemirror/state',
            '@codemirror/view',
            '@lezer/common',
            '@lezer/highlight',
            'class-variance-authority',
            'clsx',
            'tailwind-merge',
            'lucide-react',
            'i18next',
            'react-i18next',
            'zod',
            '@tanstack/react-router',
            '@tanstack/react-query',
        ],
    },
    server: {
        port: 5173,
        strictPort: true,
        proxy: {
            '/v1': {
                target: apiTarget,
                changeOrigin: true,
            },
        },
    },
    build: {
        assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
        rolldownOptions: {
            output: {
                codeSplitting: {
                    groups: [
                        {
                            name: 'vendor-react',
                            test: /[\\/]node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:react|react-dom|scheduler|@tanstack[\\/](?:query-core|react-query|router-core|react-router|history|store|react-store))[\\/]/,
                        },
                    ],
                },
            },
        },
    },
    preview: {
        port: 4173,
        strictPort: true,
        headers: contentSecurityPolicy
            ? { 'Content-Security-Policy': contentSecurityPolicy }
            : undefined,
    },
});
