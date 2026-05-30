// import { defineConfig } from "vite";
// import react from "@vitejs/plugin-react";
// import themePlugin from "@replit/vite-plugin-shadcn-theme-json";
// import path from "path";
// import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

// // Force disable React Fast Refresh to fix preamble error in deployment
// const disableReactRefresh = true;

// export default defineConfig(async () => {
//   return {
//     plugins: [
//       disableReactRefresh ?
//         // Minimal React plugin configuration for deployment
//         {
//           name: 'react-stub',
//           config() {
//             return {
//               esbuild: {
//                 jsx: 'automatic',
//                 jsxImportSource: 'react'
//               }
//             }
//           }
//         } :
//         // Full React plugin for development
//         react(),
//       !disableReactRefresh && runtimeErrorOverlay(),
//       themePlugin(),
//       ...(process.env.NODE_ENV !== "production" &&
//         process.env.REPL_ID !== undefined &&
//         !disableReactRefresh
//         ? [
//           await import("@replit/vite-plugin-cartographer").then((m) =>
//             m.cartographer(),
//           ),
//         ]
//         : []),
//     ].filter(Boolean),
//     resolve: {
//       alias: {
//         "@": path.resolve(import.meta.dirname, "client", "src"),
//         "@shared": path.resolve(import.meta.dirname, "shared"),
//         "@assets": path.resolve(import.meta.dirname, "attached_assets"),
//       },
//     },
//     root: path.resolve(import.meta.dirname, "client"),
//     build: {
//       outDir: path.resolve(import.meta.dirname, "dist/public"),
//       emptyOutDir: true,
//     },
//     server: {
//       port: 5173,
//       host: "0.0.0.0",
//       proxy: {
//         "/api": {
//           target: "http://localhost:5001",
//           changeOrigin: true,
//           secure: false,
//         },
//       },
//     },
//   };
// });
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import themePlugin from "@replit/vite-plugin-shadcn-theme-json";
import path from "path";
import { fileURLToPath } from "url";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

// Force disable React Fast Refresh to fix preamble error in deployment
const disableReactRefresh = process.env.NODE_ENV === 'production';

export default defineConfig(async () => {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));

  return {
    plugins: [
      disableReactRefresh ?
        // Minimal React plugin configuration for deployment
        ({
          name: 'react-stub',
          config() {
            return {
              esbuild: {
                jsx: 'automatic',
                jsxImportSource: 'react'
              }
            }
          }
        }) :
        // Full React plugin for development
        react(),
      !disableReactRefresh ? runtimeErrorOverlay() : null,
      themePlugin(),
      ...(process.env.NODE_ENV !== "production" &&
        process.env.REPL_ID !== undefined &&
        !disableReactRefresh
        ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
        ]
        : []),
    ].filter((p): p is any => Boolean(p)),
    resolve: {
      alias: {
        "@": path.resolve(currentDir, "client", "src"),
        "@shared": path.resolve(currentDir, "shared"),
        "@assets": path.resolve(currentDir, "attached_assets"),
      },
    },
    root: path.resolve(currentDir, "client"),
    build: {
      outDir: path.resolve(currentDir, "dist/public"),
      emptyOutDir: true,
      rollupOptions: {
        output: {
          assetFileNames: (assetInfo: any) => {
            if (assetInfo.name && assetInfo.name.endsWith('.woff2')) {
              return 'assets/[name][extname]';
            }
            return 'assets/[name]-[hash][extname]';
          }
        }
      }
    },
    server: {
      port: 5173,
      host: "0.0.0.0",
      proxy: {
        "/api": {
          target: "http://localhost:5001",
          changeOrigin: true,
          secure: false,
        },
        "/sitemap.xml": {
          target: "http://localhost:5001",
          changeOrigin: true,
          secure: false,
        },
        "/robots.txt": {
          target: "http://localhost:5001",
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
