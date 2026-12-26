import { openApi } from './server/api.js'
export default {
  base: './',
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/data/**',
        '**/*.sqlite*',
        '**/.qa/**',
      ],
    },
  },
  plugins: [
    {
      name: 'workspace-api',
      configureServer(server) {
        server.middlewares.use(openApi())
      },
      configurePreviewServer(server) {
        server.middlewares.use(openApi())
      },
    },
  ],
}
