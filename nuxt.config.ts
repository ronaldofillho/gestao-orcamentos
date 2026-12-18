export default defineNuxtConfig({
  // Mantém a estrutura atual de diretórios durante a migração para Nuxt 4.
  srcDir: '.',
  compatibilityDate: '2025-01-01',
  ssr: false,
  css: ['vuetify/styles', '~/assets/css/main.css'],
  build: { transpile: ['vuetify'] },
  vite: { define: { 'process.env.DEBUG': false } },

  typescript: { strict: true },
})
