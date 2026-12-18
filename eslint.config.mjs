import { createConfigForNuxt } from '@nuxt/eslint-config/flat'
export default createConfigForNuxt().append({ rules: { 'vue/no-multiple-template-root': 'off' } })
