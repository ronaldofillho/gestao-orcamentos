import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { reportData } from '../server/reports/data'
import { createExcel } from '../server/reports/excel'
import { createPdf } from '../server/reports/pdf'
const version = { number: 1, code: 'ORC-2026-0001', identification: 'Teste', project: 'Projeto', responsible: 'Pessoa', issuedAt: '2026-11-04T12:00:00.000Z', lines: [{ id: 'a', itemId: 'b', description: 'Item', manufacturer: '', model: '', quantity: 3, priceCents: 123 }], subtotalCents: 369, additionalCents: 51, totalCents: 420 }
describe('relatórios', () => {
  it('rejeita totais inconsistentes', () => { expect(() => reportData({ ...version, totalCents: 1 })).toThrow() })
  it('gera planilha com valores numéricos correspondentes', async () => { const buffer = await createExcel(reportData(version)); const workbook = new ExcelJS.Workbook(); await workbook.xlsx.load(buffer as never); const sheet = workbook.getWorksheet('Orçamento')!; expect(sheet.getCell('E8').value).toBe(1.23); expect(sheet.getCell('F8').value).toBe(3.69); expect(sheet.getCell('F11').value).toBe(4.2) })
  it('gera um PDF', async () => { const pdf = await createPdf(reportData(version)); expect(pdf.subarray(0, 5).toString()).toBe('%PDF-'); expect(pdf.length).toBeGreaterThan(500); expect((pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length).toBe(1) })
  it('divide um relatório longo em múltiplas páginas', async () => { const lines = Array.from({ length: 80 }, (_, i) => ({ ...version.lines[0]!, id: String(i), description: `Item ${i}` })); const data = reportData({ ...version, lines, subtotalCents: 80 * 369, totalCents: 80 * 369 + 51 }); const pdf = await createPdf(data); const pages = (pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length; expect(pages).toBeGreaterThan(1); expect(pages).toBeLessThan(10) })
})
