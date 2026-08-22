import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import path from "node:path";
import { VitePWA } from 'vite-plugin-pwa'
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import {fileURLToPath, URL} from "node:url";
import ui from '@nuxt/ui/vite';
// https://vitejs.dev/config/

// export function sourcemapExclude(): Plugin {
//     return {
//         name: 'sourcemap-exclude',
//         transform(code: string, id: string) {
//             if (id.includes('node_modules') && !id.includes('@blocksuite')) {
//                 return {
//                     code,
//                     // https://github.com/rollup/rollup/blob/master/docs/plugin-development/index.md#source-code-transformations
//                     map: { mappings: '' },
//                 };
//             }
//         },
//     };
// }

export default defineConfig({
    plugins: [
        vue(),
        // `@nuxt/ui/vite` already includes `@tailwindcss/vite`,
        // `unplugin-vue-components` and `unplugin-auto-import`.
        ui({
            colorMode: false,
            icon: {
                // Icons come from `@iconify-json/solar`. Scanning the sources for
                // `i-solar-*` names lets Nuxt UI inline only the glyphs actually
                // used into the client bundle, so nothing is fetched from the
                // Iconify API at runtime (important for the offline PWA) and the
                // 7k-icon collection stays tree-shaken.
                clientBundle: {
                    scan: {
                        // The default globs only cover `.vue/.jsx/.tsx/.md/...`,
                        // but the icon registries (`src/ui/icons.ts`,
                        // `src/room/simpleWb/icons.ts`) and option objects such as
                        // `src/room/types/index.ts` are plain `.ts` — without
                        // `ts` here those names are never seen and the icons
                        // silently render blank.
                        globInclude: ['src/**/*.{vue,ts,tsx,js,jsx}'],
                        globExclude: ['node_modules', 'dist', 'build', 'coverage', '.*'],
                    },
                },
            },
            ui: {
                drawer: {
                    slots: {
                        container: 'drawerContainer p-0!',
                    }
                },
                colors: {
                    primary: 'sky',
                    neutral: 'neutral'
                }
            },
            theme: {
                defaultVariants: {
                    size: 'sm'
                }
            }
        }),
        //sourcemapExclude(),
        vanillaExtractPlugin(),
        VitePWA({
            registerType: 'autoUpdate',
            // registerType: 'prompt',
            injectRegister: 'auto',
            pwaAssets: {
                disabled: false,
                config: true,
            },

            manifest: {
                name: 'persian meet',
                short_name: 'persian meet',
                description: 'Online Teaching',
                theme_color: '#000000',
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2,mp3}'],
                // globIgnores: ['wopi**','**{wopi}**','**{/wopi/}**','wopi/*'],
                globIgnores: ['noCacheJs.js'],
                navigateFallbackDenylist: [/^\/fs*/,/^\/upload*/,/^\/wopi*/,/^\/loleaflet*/,/^\/mwopi*/,/^\/hosting*/,/^\/lool*/,/^\/browser*/,/^\/cool*/,/^\/wstream*/,/^\/record*/,/^\/onlyoffice*/,/^\/cache*/,/^\/noCacheJs.js/,/^\/diagram*/,/^\/hostdiagram*/],
                cleanupOutdatedCaches: true,
                clientsClaim: true,
                maximumFileSizeToCacheInBytes: 300000000,
                skipWaiting: true
            },
            devOptions: {
                enabled: false
            }
        }),
    ],
    resolve: {
        extensions: ['.ts', '.js', '.vue'],
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
            src: path.resolve(__dirname, './src'),
            components: path.resolve(__dirname, './src/components'),
            stores: path.resolve(__dirname, './src/stores'),
            layouts: path.resolve(__dirname, './src/layouts'),
            pages: path.resolve(__dirname, './src/pages'),
            boot: path.resolve(__dirname, './src/boot'),
            zzzzz: path.resolve(__dirname, './zzzzz'),
            '@blocksuite22': path.resolve(__dirname, './zzzzz/blocksuite/'),
            '@persianmeet': path.resolve(__dirname, './src/'),
            '@bSuite': path.resolve(__dirname, './zzzzz-old/blocksuite'),
            '@yjs': path.resolve(__dirname, './zzzzz/node_modules/yjs'),
            '@tests': path.resolve(__dirname, './tests'),
        },
    },
    esbuild: {
        target: 'es2022',
        // rollupOptions: {
        //     output: {
        //         manualChunks(id: string) {
        //             if (id.includes('node_modules/fabric')) return 'fabric'
        //             return undefined
        //         },
        //     },
        // },
    },
});
