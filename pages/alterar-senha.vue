<script setup lang="ts">
const { api, logout } = useSession(); const password = ref(''); const confirm = ref(''); const error = ref(''); const loading = ref(false)
async function submit() {
  if (password.value.length < 12 || password.value !== confirm.value) { error.value = 'Use ao menos 12 caracteres e confirme a senha.'; return }
  loading.value = true; error.value = ''
  try { await api('/api/auth/password', { method: 'POST', body: { password: password.value } }); await logout() } catch { error.value = 'Não foi possível alterar a senha. Tente novamente.' } finally { loading.value = false }
}
</script>
<template><div class="page" style="max-width: 480px"><v-card class="pa-6"><h1 class="page-title">Defina sua senha</h1><p class="mb-4">Crie uma senha com pelo menos 12 caracteres. Após salvar, entre novamente com a nova senha.</p><v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert><v-form @submit.prevent="submit"><v-text-field v-model="password" label="Nova senha" type="password" required autocomplete="new-password" /><v-text-field v-model="confirm" label="Confirme a senha" type="password" required autocomplete="new-password" /><v-btn type="submit" color="primary" :loading="loading">Alterar senha</v-btn><v-btn variant="text" @click="logout">Sair</v-btn></v-form></v-card></div></template>
