import ExcelJS from 'exceljs'
import type { ReportData } from './data'
export async function createExcel(data: ReportData): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook(); const sheet = workbook.addWorksheet('Orçamento', { views: [{ state: 'frozen', ySplit: 7 }], pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } })
  sheet.columns = [{ width: 35 }, { width: 20 }, { width: 20 }, { width: 13 }, { width: 18 }, { width: 18 }]
  sheet.mergeCells('A1:F1'); sheet.getCell('A1').value = 'POLO DE INOVAÇÃO IFPB · ASSERT'
  sheet.getCell('A1').font = { bold: true, size: 15, color: { argb: 'FF176B58' } }
  sheet.mergeCells('A2:F2'); sheet.getCell('A2').value = `${data.code} · Versão ${data.number}`
  sheet.mergeCells('A3:F3'); sheet.getCell('A3').value = `Identificação: ${data.identification}`
  sheet.mergeCells('A4:F4'); sheet.getCell('A4').value = `Projeto: ${data.project}`
  sheet.mergeCells('A5:F5'); sheet.getCell('A5').value = `Responsável: ${data.responsible} · Emissão: ${new Date(data.issuedAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}`
  sheet.getRow(7).values = ['Descrição', 'Fabricante', 'Modelo', 'Quantidade', 'Valor unitário', 'Subtotal']
  sheet.getRow(7).font = { bold: true, color: { argb: 'FFFFFFFF' } }; sheet.getRow(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF176B58' } }
  for (const line of data.lines) { const row = sheet.addRow([line.description, line.manufacturer, line.model, line.quantity, line.priceCents / 100, Math.round(line.quantity * 10 * line.priceCents / 10) / 100]); row.getCell(5).numFmt = '"R$" #,##0.00'; row.getCell(6).numFmt = '"R$" #,##0.00' }
  sheet.autoFilter = { from: 'A7', to: `F${7 + data.lines.length}` }
  for (const [label, cents] of [['Subtotal dos itens', data.subtotalCents], ['Valor adicional', data.additionalCents], ['Total geral', data.totalCents]] as const) { const row = sheet.addRow(['', '', '', '', label, cents / 100]); row.getCell(6).numFmt = '"R$" #,##0.00'; row.font = { bold: true } }
  sheet.addRow([]); sheet.addRow(['Sistema de Gestão de Orçamentos']); sheet.addRow(['Assinatura do responsável: __________________________________'])
  return Buffer.from(await workbook.xlsx.writeBuffer())
}
