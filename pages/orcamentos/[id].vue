<script setup lang="ts">
import type { Budget } from '~/shared/budget'
import type { BudgetLine } from '~/shared/composition'
import type { CatalogItem } from '~/shared/schemas'
import { calculateTotals } from '~/shared/composition'
import { formatBRL, parseBRL } from '~/shared/money'
type Detail = Budget & { lines?: BudgetLine[], additionalCents?: number }
type Version = { number: number, code: string, identification: string, project: string, responsible: string, issuedAt: string, lines: BudgetLine[], subtotalCents: number, additionalCents: number, totalCents: number }
const { api } = useSession(); const route = useRoute(); const id = String(route.params.id)
const versions = ref<Version[]>([]); const budget = ref<Detail | null>(null); const catalog = ref<CatalogItem[]>([]); const selected = ref<string | null>(null); const quantity = ref(1); const additional = ref('0,00'); const loading = ref(true); const saving = ref(false); const error = ref('')
const reserve = ref(false)
const catalogSearch = ref(''); const catalogPage = ref(1); const catalogTotal = ref(0)
async function loadCatalog() { const result = await api<{ items: CatalogItem[], total: number }>('/api/catalogo', { query: { page: catalogPage.value, search: catalogSearch.value || '', status: 'ativos' } }); catalog.value = result.items; catalogTotal.value = result.total }
let catalogTimer: ReturnType<typeof setTimeout> | undefined
watch(catalogSearch, () => { catalogPage.value = 1; clearTimeout(catalogTimer); catalogTimer = setTimeout(() => { void loadCatalog().catch(() => { error.value = 'Não foi possível carregar o catálogo.' }) }, 250) })
watch(catalogPage, () => { void loadCatalog().catch(() => { error.value = 'Não foi possível carregar o catálogo.' }) })
onBeforeUnmount(() => clearTimeout(catalogTimer))
const activeItems = computed(() => catalog.value.filter(i => i.active))
const selectedItem = computed(() => catalog.value.find(i => i.id === selected.value))
const totals = computed(() => calculateTotals(budget.value?.lines || [], budget.value?.additionalCents || 0))
async function load() { loading.value = true; try { const [b, v] = await Promise.all([api<Detail>(`/api/orcamentos/${id}`), api<Version[]>(`/api/orcamentos/${id}/versoes`), loadCatalog()]); budget.value = b; versions.value = v; additional.value = ((b.additionalCents || 0) / 100).toFixed(2).replace('.', ',') } catch { error.value = 'Não foi possível carregar o orçamento.' } finally { loading.value = false } }
async function change(action: Record<string, unknown>) { if (!budget.value || saving.value) return; saving.value = true; error.value = ''; try { await api(`/api/orcamentos/${id}/composicao`, { method: 'POST', body: { ...action, revision: budget.value.revision } }); await load() } catch (e: unknown) { error.value = (e as { statusCode?: number }).statusCode === 409 ? 'O orçamento foi alterado. Atualize a página.' : 'Não foi possível salvar. Confira item, quantidade e limites.' } finally { saving.value = false } }
async function transition(action: 'emitir' | 'nova-versao') { if (!budget.value || saving.value) return; saving.value = true; error.value = ''; try { await api(`/api/orcamentos/${id}/${action}`, { method: 'POST', body: { revision: budget.value.revision, ...(action === 'emitir' ? { reserve: reserve.value } : {}) } }); await load() } catch (e: unknown) { const failure = e as { statusCode?: number, data?: { statusMessage?: string } }; error.value = failure.data?.statusMessage || (failure.statusCode === 409 ? 'O orçamento foi alterado. Atualize a página.' : 'Não foi possível concluir a operação.') } finally { saving.value = false } }
async function download(version: Version, format: 'pdf' | 'xlsx') { if (saving.value) return; saving.value = true; error.value = ''; try { const blob = await api<Blob>(`/api/orcamentos/${id}/versoes/${version.number}/${format}`, { responseType: 'blob' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${version.code}-v${version.number}.${format}`; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000) } catch { error.value = 'Não foi possível gerar o relatório.' } finally { saving.value = false } }
function add() { if (!selected.value || !Number.isFinite(Number(quantity.value)) || Number(quantity.value) < 0.1 || (selectedItem.value?.unit !== 'metro' && !Number.isInteger(Number(quantity.value)))) { error.value = 'Informe uma quantidade válida para a unidade do item.'; return }; void change({ action: 'add', itemId: selected.value, quantity: Number(quantity.value) }) }
function setQuantity(line: BudgetLine, event: Event) { const value = Number((event.target as HTMLInputElement).value); if (!Number.isFinite(value) || value < 0.1 || (line.unit !== 'metro' && !Number.isInteger(value))) { error.value = 'Informe uma quantidade válida para a unidade do item.'; return }; void change({ action: 'quantity', lineId: line.id, quantity: value }) }
function saveAdditional() { try { void change({ action: 'additional', additionalCents: parseBRL(additional.value) }) } catch { error.value = 'Informe um valor adicional válido.' } }
onMounted(load)
</script>
<template>
  <div class="page">
    <v-btn to="/orcamentos" variant="text" class="mb-5 back-link">← &nbsp; Voltar aos orçamentos</v-btn>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <template v-if="budget">
      <div class="actions mb-6">
        <div style="flex: 1; min-width: 240px"><p class="eyebrow">{{ budget.code }} · VERSÃO {{ budget.currentVersion }}</p><h1 class="page-title">{{ budget.identification }}</h1><p class="muted">{{ budget.project }} · Responsável: {{ budget.responsible }}</p></div>
        <v-chip :color="budget.status === 'RASCUNHO' ? 'primary' : 'success'" variant="tonal" class="me-2">{{ budget.status === 'RASCUNHO' ? 'Em elaboração' : 'Emitido' }}</v-chip>
        <v-checkbox v-if="budget.status === 'RASCUNHO'" v-model="reserve" label="Reservar materiais ao emitir" hide-details /><v-btn v-if="budget.status === 'RASCUNHO'" color="primary" size="large" :disabled="saving" @click="transition('emitir')">Emitir versão</v-btn>
        <v-btn v-else color="primary" size="large" :disabled="saving" @click="transition('nova-versao')">Criar nova versão</v-btn>
      </div>
      <v-row>
        <v-col cols="12" lg="8">
          <v-card class="card-pad mb-5">
            <div class="mb-5"><h2 class="section-title">Incluir item</h2><p class="section-copy">Selecione um item do catálogo e informe a quantidade.</p></div>
            <v-row align="start">
              <v-col cols="12" sm="8"><v-text-field v-model="catalogSearch" label="Buscar item" clearable /><v-select v-model="selected" label="Item do catálogo" :items="activeItems.map(i => ({ title: `${i.description} — ${i.manufacturer} ${i.model} — ${formatBRL(i.priceCents)}`, value: i.id }))" :disabled="budget.status !== 'RASCUNHO'" hide-details /></v-col>
              <v-col cols="12" sm="4"><v-text-field v-model.number="quantity" type="number" label="Quantidade" min="0.1" :step="selectedItem?.unit === 'metro' ? 0.1 : 1" :disabled="budget.status !== 'RASCUNHO'" hide-details /></v-col>
            </v-row>
            <v-pagination v-if="catalogTotal > 25" v-model="catalogPage" :length="Math.ceil(catalogTotal / 25)" /><div v-if="selectedItem" class="item-preview mt-4"><img v-if="selectedItem.hasImage" :src="`/api/catalogo/${selectedItem.id}/imagem`" alt="" width="64" height="64" style="object-fit:cover"><span v-if="selectedItem.stockControlled">Disponível: {{ selectedItem.available ?? 'não conferido' }} {{ selectedItem.unit }}</span><div><span>ITEM SELECIONADO</span><strong>{{ selectedItem.description }}</strong><small>{{ selectedItem.manufacturer || '—' }} · {{ selectedItem.model || '—' }}</small></div><div><span>VALOR UNITÁRIO</span><strong>{{ formatBRL(selectedItem.priceCents) }}</strong></div></div>
            <div class="actions mt-4"><v-btn color="primary" :loading="saving" :disabled="saving || budget.status !== 'RASCUNHO'" @click="add">+ &nbsp; Incluir item</v-btn><span class="muted text-caption">Itens ativos do catálogo.</span></div>
          </v-card>
          <v-card class="card-pad mb-5"><div class="mb-4"><h2 class="section-title">Itens do orçamento</h2><p class="section-copy">Confira os valores e ajuste as quantidades.</p></div>
            <v-table><thead><tr><th>Item</th><th>Fabricante / modelo</th><th>Quantidade</th><th>Valor unitário</th><th>Subtotal</th><th>Ações</th></tr></thead><tbody><tr v-for="line in budget.lines || []" :key="line.id"><td><strong>{{ line.description }}</strong><div v-if="line.requiresReview" class="text-error text-caption">Item inativo: substitua</div></td><td>{{ line.manufacturer || '—' }}<br><span class="muted">{{ line.model || '—' }}</span></td><td><v-text-field :model-value="line.quantity" type="number" min="0.1" :step="line.unit === 'metro' ? 0.1 : 1" density="compact" hide-details :disabled="saving || budget.status !== 'RASCUNHO'" aria-label="Quantidade" style="width: 100px" @change="setQuantity(line, $event)" /></td><td>{{ formatBRL(line.priceCents) }}</td><td><strong>{{ formatBRL(Math.round(line.priceCents * line.quantity)) }}</strong></td><td><v-btn variant="text" size="small" color="error" :disabled="saving || budget.status !== 'RASCUNHO'" @click="change({ action: 'remove', lineId: line.id })">Remover</v-btn></td></tr></tbody></v-table>
            <div v-if="!budget.lines?.length" class="empty-state">Nenhum item incluído. Selecione um item acima para começar.</div>
          </v-card>
          <v-card class="card-pad"><div class="mb-4"><h2 class="section-title">Histórico de versões</h2><p class="section-copy">Consulte e baixe as versões emitidas.</p></div><div v-if="!versions.length" class="empty-state">Nenhuma versão emitida até o momento.</div>
            <v-expansion-panels v-else variant="accordion"><v-expansion-panel v-for="version in versions" :key="version.number" :title="`Versão ${version.number} — ${new Date(version.issuedAt).toLocaleString('pt-BR')}`"><v-expansion-panel-text><div class="actions mb-4"><v-btn variant="tonal" color="primary" :disabled="saving" @click="download(version, 'pdf')">Baixar PDF</v-btn><v-btn variant="tonal" color="primary" :disabled="saving" @click="download(version, 'xlsx')">Baixar Excel</v-btn></div><p><strong>{{ version.code }} · {{ version.identification }}</strong></p><p class="muted mb-3">{{ version.project }} · {{ version.responsible }}</p><v-table><thead><tr><th>Descrição</th><th>Fabricante</th><th>Modelo</th><th>Quantidade</th><th>Valor unitário</th><th>Subtotal</th></tr></thead><tbody><tr v-for="line in version.lines" :key="line.id"><td>{{ line.description }}</td><td>{{ line.manufacturer || '—' }}</td><td>{{ line.model || '—' }}</td><td>{{ line.quantity }}</td><td>{{ formatBRL(line.priceCents) }}</td><td>{{ formatBRL(line.quantity * line.priceCents) }}</td></tr></tbody></v-table><p class="mt-4">Subtotal: {{ formatBRL(version.subtotalCents) }} · Adicional: {{ formatBRL(version.additionalCents) }} · <strong>Total: {{ formatBRL(version.totalCents) }}</strong></p></v-expansion-panel-text></v-expansion-panel></v-expansion-panels>
          </v-card>
        </v-col>
        <v-col cols="12" lg="4"><v-card class="card-pad summary-card"><h2 class="section-title">Resumo financeiro</h2><p class="section-copy mb-5">Valores desta versão do orçamento.</p><v-text-field v-model="additional" label="Valor adicional (R$)" hint="Exemplo: 1.234,56" persistent-hint :disabled="budget.status !== 'RASCUNHO'" /><v-btn class="mt-3" block variant="tonal" color="primary" :disabled="saving || budget.status !== 'RASCUNHO'" @click="saveAdditional">Salvar valor adicional</v-btn><div class="summary-panel mt-5"><div class="summary-row"><span>Subtotal dos itens</span><strong>{{ formatBRL(totals.subtotalCents) }}</strong></div><div class="summary-row"><span>Valor adicional</span><strong>{{ formatBRL(totals.additionalCents) }}</strong></div><div class="summary-row summary-total"><span>Total geral</span><span>{{ formatBRL(totals.totalCents) }}</span></div></div></v-card></v-col>
      </v-row>
    </template>
  </div>
</template>
