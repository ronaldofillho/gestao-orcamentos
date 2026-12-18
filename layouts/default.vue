<script setup lang="ts">
import { useDisplay } from 'vuetify'
const { profile, logout } = useSession()
const { mobile } = useDisplay()
const drawer = ref<boolean | null>(null)
const route = useRoute()
const pageTitle = computed(() => route.path.startsWith('/orcamentos') ? 'Orçamentos' : route.path.startsWith('/estoque') ? 'Estoque' : route.path.startsWith('/catalogo') ? 'Catálogo' : route.path.startsWith('/usuarios') ? 'Usuários' : 'Visão geral')
</script>
<template>
  <template v-if="profile && !profile.mustChangePassword">
    <v-navigation-drawer v-model="drawer" :temporary="mobile" width="260" class="app-sidebar" color="surface">
      <div class="sidebar-brand"><div class="brand-mark" aria-hidden="true">G</div><div><strong>Gestão de<br>Orçamentos</strong><span>POLO DE INOVAÇÃO · ASSERT</span></div></div>
      <div class="sidebar-label">ÁREA DE TRABALHO</div>
      <v-list nav class="sidebar-nav">
        <v-list-item to="/" exact title="Visão geral"><template #prepend><span class="nav-symbol" aria-hidden="true">◫</span></template></v-list-item>
        <v-list-item to="/orcamentos" title="Orçamentos"><template #prepend><span class="nav-symbol" aria-hidden="true">▤</span></template></v-list-item>
        <v-list-item to="/catalogo" title="Catálogo"><template #prepend><span class="nav-symbol" aria-hidden="true">▦</span></template></v-list-item>
        <v-list-item to="/estoque" title="Estoque"><template #prepend><span class="nav-symbol" aria-hidden="true">▥</span></template></v-list-item>
        <v-list-item v-if="profile.role === 'admin'" to="/usuarios" title="Usuários"><template #prepend><span class="nav-symbol" aria-hidden="true">◎</span></template></v-list-item>
      </v-list>
      <template #append><div class="sidebar-footer"><div class="user-avatar">{{ profile.name.charAt(0).toUpperCase() }}</div><div class="user-details"><strong>{{ profile.name }}</strong><span>{{ profile.role === 'admin' ? 'Administrador' : 'Usuário' }}</span></div><v-btn variant="text" size="small" aria-label="Sair da conta" @click="logout">Sair</v-btn></div></template>
    </v-navigation-drawer>
    <v-app-bar flat class="app-topbar" height="68">
      <v-btn v-if="mobile" variant="text" aria-label="Abrir menu de navegação" class="menu-toggle" @click="drawer = !drawer">☰</v-btn>
      <div class="topbar-content"><div><span class="topbar-caption">ESPAÇO DE TRABALHO</span><strong>{{ pageTitle }}</strong></div><span class="topbar-user">{{ profile.name }}</span></div>
    </v-app-bar>
  </template>
  <v-main><slot /></v-main>
</template>
