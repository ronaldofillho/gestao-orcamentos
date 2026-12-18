<script setup lang="ts">
const { profile } = useSession()
</script>
<template>
  <div class="page">
    <div class="welcome-panel mb-7"><div><p class="welcome-kicker">ÁREA DE TRABALHO</p><h1>Olá, {{ profile?.name }}.</h1><p>Organize itens, acompanhe o estoque e prepare orçamentos em um só lugar.</p><v-btn to="/orcamentos" color="primary" size="large" class="mt-5">Acessar orçamentos &nbsp; →</v-btn></div><div class="welcome-art" aria-hidden="true"><span>GESTÃO</span><strong>Mais clareza<br>em cada projeto.</strong><div class="art-bars"><i /><i /><i /><i /></div></div></div>
    <div class="mb-4"><p class="eyebrow">ACESSO RÁPIDO</p><h2 class="section-title">O que você precisa fazer?</h2><p class="section-copy">Escolha uma área para começar.</p></div>
    <v-row>
      <v-col cols="12" md="4"><v-card to="/orcamentos" class="quick-card"><div class="quick-icon">▤</div><h3>Orçamentos</h3><p>Crie, consulte e acompanhe suas versões.</p><span>Acessar orçamentos &nbsp; →</span></v-card></v-col>
      <v-col cols="12" md="4"><v-card to="/catalogo" class="quick-card"><div class="quick-icon">▦</div><h3>Catálogo de itens</h3><p>Organize os itens e seus valores.</p><span>Acessar catálogo &nbsp; →</span></v-card></v-col>
      <v-col cols="12" md="4"><v-card to="/estoque" class="quick-card"><div class="quick-icon">▥</div><h3>Estoque</h3><p>Consulte saldos e acompanhe entradas e retiradas.</p><span>Acessar estoque &nbsp; →</span></v-card></v-col>
      <v-col v-if="profile?.role === 'admin'" cols="12" md="4"><v-card to="/usuarios" class="quick-card"><div class="quick-icon">◎</div><h3>Usuários</h3><p>Gerencie os acessos da sua equipe.</p><span>Gerenciar usuários &nbsp; →</span></v-card></v-col>
    </v-row>
  </div>
</template>
