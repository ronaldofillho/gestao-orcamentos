<script setup lang="ts">
import type { UserProfile } from '~/shared/schemas'
const { api, profile } = useSession()
type Item = { id: string, description: string, category: string | null, unit: string | null, stockControlled: boolean, physical: number | null, reserved: number | null, available: number | null }
type Request = { id: string, description: string, category: string, quantity: number, status: string, requester: string, requestedAt: string, approver: string | null, decidedAt: string | null }
type Reservation = { id: string, itemId: string, description: string, code: string, version: number, remaining: number }
type Movement = { kind: string, quantity: number, reason: string, description: string, actor: string, requester: string | null, approver: string | null, createdAt: string, requestedAt: string | null, decidedAt: string | null }
type Data = { items: Item[], requests: Request[], reservations: Reservation[], movements: Movement[], approvers: { category: string, userId: string, name: string }[], totals: { items: number, requests: number, reservations: number, movements: number } }
const loading = ref(false)
const data = ref<Data>({ items: [], requests: [], reservations: [], movements: [], approvers: [], totals: { items: 0, requests: 0, reservations: 0, movements: 0 } }); const users = ref<UserProfile[]>([]); const error = ref(''); const success = ref(''); const busy = ref(false)
const pages = reactive({ items: 1, requests: 1, reservations: 1, movements: 1, itemsSize: 10, requestsSize: 10, reservationsSize: 10, movementsSize: 10 })
const headers = {
  items: [{ title:'Item', key:'description' }, { title:'Setor', key:'category' }, { title:'Unidade', key:'unit' }, { title:'Físico', key:'physical' }, { title:'Reservado', key:'reserved' }, { title:'Disponível', key:'available' }],
  requests: [{ title:'Item / setor', key:'description' }, { title:'Quantidade', key:'quantity' }, { title:'Solicitante / data', key:'requester' }, { title:'Situação', key:'status' }, { title:'Responsável / data', key:'approver' }, { title:'Ações', key:'actions' }],
  reservations: [{ title:'Orçamento / versão', key:'code' }, { title:'Item', key:'description' }, { title:'Quantidade restante', key:'remaining' }, { title:'Ações', key:'actions' }],
  movements: [{ title:'Data', key:'createdAt' }, { title:'Item', key:'description' }, { title:'Movimentação', key:'kind' }, { title:'Quantidade', key:'quantity' }, { title:'Responsável', key:'actor' }, { title:'Solicitante / data', key:'requester' }, { title:'Aprovador / data', key:'approver' }, { title:'Motivo', key:'reason' }],
}
for (const group of Object.values(headers)) for (const header of group) Object.assign(header, { sortable: false })
const adminSearch = ref(''); let adminTimer: ReturnType<typeof setTimeout> | undefined
async function loadAdmins() { if (profile.value?.role !== 'admin') return; const result = await api<{ items: UserProfile[] }>('/api/usuarios', { query: { page: 1, pageSize: 50, adminsOnly: 'true', search: adminSearch.value || '' } }); users.value = result.items }
watch(adminSearch, () => { clearTimeout(adminTimer); adminTimer = setTimeout(() => { void loadAdmins().catch(() => { error.value = 'Não foi possível buscar administradores.' }) }, 250) })
const search = ref(''); const itemId = ref<string | null>(null); const action = ref('request'); const quantity = ref(1); const reason = ref(''); const reservationId = ref<string | null>(null); const category = ref('Automação'); const userId = ref<string | null>(null)
const actionLabels: Record<string, { title: string, help: string, button: string, quantity: string }> = {
  request: { title: 'Solicitar retirada', help: 'Peça a retirada de material. O saldo só será reduzido quando o responsável pelo setor aprovar.', button: 'Solicitar retirada', quantity: 'Quantidade solicitada' },
  initial: { title: 'Registrar saldo inicial', help: 'Informe a quantidade contada no estoque pela primeira vez, inclusive zero se não houver unidades.', button: 'Registrar saldo inicial', quantity: 'Quantidade contada' },
  entry: { title: 'Registrar entrada', help: 'Informe apenas a quantidade que chegou. Ela será somada ao saldo físico.', button: 'Registrar entrada', quantity: 'Quantidade recebida' },
  adjustment: { title: 'Corrigir saldo físico', help: 'Informe o total contado agora, não a diferença. O saldo não pode ser menor que a quantidade reservada.', button: 'Corrigir saldo', quantity: 'Total contado' },
}
const movementLabels: Record<string, string> = { initial: 'Saldo inicial', entry: 'Entrada', adjustment: 'Ajuste de saldo', withdrawal: 'Retirada', reservation: 'Reserva', release: 'Cancelamento de reserva' }
const statusLabels: Record<string, string> = { pending: 'Aguardando aprovação', approved: 'Aprovada', rejected: 'Rejeitada' }
const actionInfo = computed(() => actionLabels[action.value]!)
const chosenStockItem = ref<Item | null>(null)
const item = computed(() => data.value.items.find(i => i.id === itemId.value) || (chosenStockItem.value?.id === itemId.value ? chosenStockItem.value : undefined))
const itemOptions = computed(() => { const list = data.value.items.slice(); if (chosenStockItem.value && !list.some(i => i.id === chosenStockItem.value?.id)) list.push(chosenStockItem.value); return list.map(i => ({ title: i.description, value: i.id })) })
const reservations = computed(() => data.value.reservations.filter(r => r.itemId === itemId.value))
let stockRequest = 0
async function load() { const current = ++stockRequest; loading.value = true; try { const result = await api<Data>('/api/estoque', { query: { ...pages, search: search.value || '', ...(itemId.value ? { itemId: itemId.value } : {}) } }); if (current !== stockRequest) return; data.value = result; if (profile.value?.role === 'admin' && !users.value.length) await loadAdmins() } catch { if (current === stockRequest) error.value = 'Não foi possível carregar o estoque.' } finally { if (current === stockRequest) loading.value = false } }
async function submit(body: Record<string, unknown>) { busy.value = true; error.value = ''; success.value = ''; try { await api('/api/estoque', { method: 'POST', body }); success.value = body.action === 'request' ? 'Solicitação enviada para aprovação.' : body.action === 'approve' ? 'Retirada aprovada e saldo atualizado.' : body.action === 'reject' ? 'Solicitação rejeitada.' : body.action === 'approver' ? 'Responsável pelo setor atualizado.' : body.action === 'release' ? 'Reserva cancelada.' : 'Saldo atualizado com sucesso.'; await load() } catch (e) { error.value = (e as { data?: { statusMessage?: string } }).data?.statusMessage || 'Não foi possível registrar a operação.' } finally { busy.value = false } }
function save() { if (!itemId.value) { error.value = 'Selecione um item.'; return }; void submit(action.value === 'request' ? { action: 'request', itemId: itemId.value, quantity: Number(quantity.value), ...(reservationId.value ? { reservationId: reservationId.value } : {}) } : { action: action.value, itemId: itemId.value, quantity: Number(quantity.value), reason: reason.value }) }
watch(pages, () => { void load() })
let timer: ReturnType<typeof setTimeout> | undefined
watch(search, () => { pages.items = 1; clearTimeout(timer); timer = setTimeout(() => { void load() }, 250) })
watch(itemId, value => { chosenStockItem.value = data.value.items.find(i => i.id === value) || null; pages.reservations = 1; void load() })
onBeforeUnmount(() => { clearTimeout(timer); clearTimeout(adminTimer) })
onMounted(load)
</script>
<template>
  <div class="page">
    <div class="page-heading"><h1 class="page-title">Controle de estoque</h1><p class="muted">Consulte quantidades, registre entradas e acompanhe retiradas e reservas.</p></div>
    <v-alert v-if="error" type="error" closable class="mb-4" @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="success" type="success" closable class="mb-4" @click:close="success = ''">{{ success }}</v-alert>
    <v-card class="card-pad mb-5">
      <div class="section-heading"><h2 class="section-title">Saldo dos itens</h2><p class="section-copy">Físico é a quantidade contada; reservado é o material separado para orçamentos; disponível é o físico menos o reservado.</p></div>
      <div class="guide-box mb-4">Para um item aparecer aqui, abra o <NuxtLink to="/catalogo">Catálogo</NuxtLink>, edite o item e ative <strong>Controlar estoque</strong>. Depois, registre o saldo inicial com a quantidade contada.</div>
      <v-text-field v-model="search" label="Buscar item pelo nome" clearable />
      <v-progress-linear v-if="loading" indeterminate class="mb-3" />
      <v-data-table-server v-model:page="pages.items" v-model:items-per-page="pages.itemsSize" :items-per-page-options="[10, 25, 50]" :headers="headers.items" :items="data.items" :items-length="data.totals.items" :loading="loading" no-data-text="Nenhum item encontrado. Ative o controle no catálogo ou ajuste a busca." item-value="id"><template #[`item.category`]="{ item: row }">{{ row.category || 'Revisar' }}</template><template #[`item.physical`]="{ item: row }">{{ row.physical ?? 'Não conferido' }}</template><template #[`item.reserved`]="{ item: row }">{{ row.reserved ?? '—' }}</template><template #[`item.available`]="{ item: row }">{{ row.available ?? '—' }}</template></v-data-table-server>
      <p class="section-copy mt-3">“Não conferido” indica que o saldo inicial ainda não foi registrado. Zero indica que o item foi conferido e está sem unidades.</p>
    </v-card>
    <v-card class="card-pad mb-5">
      <div class="section-heading"><h2 class="section-title">Movimentar estoque</h2><p class="section-copy">Selecione um item e escolha o que deseja fazer. Use a busca acima para encontrá-lo.</p></div>
      <v-select v-model="itemId" label="Item" clearable :items="itemOptions" @update:model-value="reservationId = null" />
      <v-select v-model="action" label="O que você deseja fazer?" :items="[{title:'Solicitar retirada', value:'request'}, ...(profile?.role === 'admin' ? [{title:'Registrar saldo inicial',value:'initial'},{title:'Registrar entrada',value:'entry'},{title:'Corrigir saldo físico',value:'adjustment'}] : [])]" />
      <div class="guide-box mb-4"><strong>{{ actionInfo.title }}</strong><p>{{ actionInfo.help }}</p></div>
      <v-select v-if="action === 'request' && reservations.length" v-model="reservationId" label="Retirar de uma reserva (opcional)" clearable :items="reservations.map(r => ({title: `${r.code} v${r.version}: ${r.remaining}`, value:r.id}))" />
      <v-text-field v-model.number="quantity" :label="actionInfo.quantity" type="number" :step="item?.unit === 'metro' ? 0.1 : 1" :suffix="item?.unit || ''" />
      <v-text-field v-if="action !== 'request'" v-model="reason" label="Motivo" hint="Descreva por que está registrando esta movimentação." persistent-hint />
      <v-btn color="primary" class="mt-4" :loading="busy" @click="save">{{ actionInfo.button }}</v-btn>
    </v-card>
    <v-card v-if="profile?.role === 'admin'" class="card-pad mb-5">
      <div class="section-heading"><h2 class="section-title">Responsáveis por setor</h2><p class="section-copy">Defina o administrador que pode aprovar ou rejeitar retiradas de cada setor.</p></div>
      <p v-for="a in data.approvers" :key="a.category" class="mb-2">{{ a.category }}: <strong>{{ a.name }}</strong></p>
      <p v-if="!data.approvers.length" class="muted mb-4">Nenhum responsável configurado.</p>
      <v-select v-model="category" class="mt-4" label="Setor" :items="['Automação', 'Mecânica', 'Software']" />
      <v-autocomplete v-model="userId" v-model:search="adminSearch" label="Administrador responsável" :items="users.map(u => ({title:u.name,value:u.id}))" no-filter hint="Digite o nome ou e-mail para buscar." persistent-hint />
      <v-btn color="primary" variant="tonal" :disabled="!userId" :loading="busy" @click="submit({ action:'approver', category, userId })">Salvar responsável</v-btn>
    </v-card>
    <v-card class="card-pad mb-5">
      <div class="section-heading"><h2 class="section-title">Solicitações de retirada</h2><p class="section-copy">Acompanhe os pedidos e suas decisões. Somente o responsável configurado pode aprovar ou rejeitar.</p></div>
      <v-data-table-server v-model:page="pages.requests" v-model:items-per-page="pages.requestsSize" :items-per-page-options="[10, 25, 50]" :headers="headers.requests" :items="data.requests" :items-length="data.totals.requests" :loading="loading" no-data-text="Nenhuma solicitação registrada." item-value="id"><template #[`item.description`]="{ item: row }">{{ row.description }} / {{ row.category }}</template><template #[`item.requester`]="{ item: row }">{{ row.requester }} · {{ new Date(row.requestedAt).toLocaleString('pt-BR') }}</template><template #[`item.status`]="{ item: row }">{{ statusLabels[row.status] || row.status }}</template><template #[`item.approver`]="{ item: row }">{{ row.approver || '—' }} {{ row.decidedAt ? new Date(row.decidedAt).toLocaleString('pt-BR') : '' }}</template><template #[`item.actions`]="{ item: row }"><div v-if="row.status === 'pending' && data.approvers.some(a => a.category === row.category && a.userId === profile?.id)" class="actions"><v-btn size="small" :disabled="busy" @click="submit({action:'approve',requestId:row.id})">Aprovar</v-btn><v-btn size="small" :disabled="busy" @click="submit({action:'reject',requestId:row.id})">Rejeitar</v-btn></div></template></v-data-table-server>
    </v-card>
    <v-card class="card-pad mb-5">
      <div class="section-heading"><h2 class="section-title">Reservas de orçamentos</h2><p class="section-copy">Materiais reservados ao emitir um orçamento. Permanecem separados até a retirada ou o cancelamento.</p><p v-if="itemId" class="section-copy">Exibindo reservas do item selecionado. Limpe a seleção para ver todas.</p></div>
      <v-data-table-server v-model:page="pages.reservations" v-model:items-per-page="pages.reservationsSize" :items-per-page-options="[10, 25, 50]" :headers="headers.reservations" :items="data.reservations" :items-length="data.totals.reservations" :loading="loading" no-data-text="Nenhuma reserva ativa encontrada." item-value="id"><template #[`item.code`]="{ item: row }">{{ row.code }} v{{ row.version }}</template><template #[`item.actions`]="{ item: row }"><v-btn v-if="profile?.role === 'admin'" size="small" :disabled="busy" @click="submit({action:'release',reservationId:row.id})">Cancelar reserva</v-btn></template></v-data-table-server>
    </v-card>
    <v-card class="card-pad mb-5">
      <div class="section-heading"><h2 class="section-title">Histórico de movimentações</h2><p class="section-copy">Consulte entradas, ajustes, reservas e retiradas registradas.</p></div>
      <v-data-table-server v-model:page="pages.movements" v-model:items-per-page="pages.movementsSize" :items-per-page-options="[10, 25, 50]" :headers="headers.movements" :items="data.movements" :items-length="data.totals.movements" :loading="loading" no-data-text="Nenhuma movimentação registrada."><template #[`item.createdAt`]="{ item: row }">{{ new Date(row.createdAt).toLocaleString('pt-BR') }}</template><template #[`item.kind`]="{ item: row }">{{ movementLabels[row.kind] || row.kind }}</template><template #[`item.requester`]="{ item: row }">{{ row.requester || '—' }} {{ row.requestedAt ? new Date(row.requestedAt).toLocaleString('pt-BR') : '' }}</template><template #[`item.approver`]="{ item: row }">{{ row.approver || '—' }} {{ row.decidedAt ? new Date(row.decidedAt).toLocaleString('pt-BR') : '' }}</template><template #[`item.reason`]="{ item: row }">{{ row.reason || '—' }}</template></v-data-table-server>
    </v-card>
  </div>
</template>
