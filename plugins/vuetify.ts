import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { pt } from 'vuetify/locale'
export default defineNuxtPlugin((app) => {
  app.vueApp.use(createVuetify({
    components, directives,
    locale: { locale: 'pt', messages: { pt } },
    defaults: {
      VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary', rounded: 'lg' },
      VSelect: { variant: 'outlined', density: 'comfortable', color: 'primary', rounded: 'lg' },
      VBtn: { rounded: 'lg', elevation: 0 },
      VCard: { rounded: 'xl', elevation: 0 },
    },
    theme: { defaultTheme: 'institutional', themes: { institutional: { dark: false, colors: { primary: '#176B58', secondary: '#2F9E41', error: '#CD191E', background: '#F5F8F6', surface: '#FFFFFF' } } } },
  }))
})
