<script setup lang="ts">
const { login } = useSession()
const email = ref(''); const password = ref(''); const error = ref(''); const loading = ref(false)
async function submit() {
  loading.value = true; error.value = ''
  try { await login(email.value, password.value); await navigateTo('/') } catch { error.value = 'Não foi possível entrar. Verifique suas credenciais e o acesso à conta.' } finally { loading.value = false }
}
</script>
<template><div class="page" style="max-width: 480px; padding-top: 10vh"><v-card rounded="lg" class="pa-6" elevation="2"><p class="muted">POLO DE INOVAÇÃO · ASSERT</p><h1 class="page-title">Gestão de Orçamentos</h1><p class="mb-6 muted">Informe o e-mail e a senha cadastrados para acessar o sistema.</p><v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert><v-form @submit.prevent="submit"><v-text-field v-model="email" label="E-mail" type="email" required autocomplete="username" /><v-text-field v-model="password" label="Senha" type="password" required autocomplete="current-password" /><v-btn type="submit" color="primary" block :loading="loading">Entrar</v-btn></v-form></v-card></div></template>
