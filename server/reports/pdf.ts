import PDFDocument from 'pdfkit'
import type { ReportData } from './data'
import { formatBRL } from '../../shared/money'

export function createPdf(data: ReportData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true })
    const chunks: Buffer[] = []
    doc.on('data', chunk => chunks.push(chunk)); doc.on('error', reject); doc.on('end', () => resolve(Buffer.concat(chunks)))
    const left = 40; const right = 555; const bottom = 745
    const columns = [{ x: 48, width: 155 }, { x: 211, width: 80 }, { x: 299, width: 70 }, { x: 376, width: 32 }, { x: 414, width: 65 }, { x: 486, width: 61 }]
    function documentHeader() {
      doc.rect(left, 36, 4, 34).fill('#2F9E41')
      doc.fillColor('#176B58').font('Helvetica-Bold').fontSize(10).text('POLO DE INOVAÇÃO IFPB  ·  ASSERT', left + 14, 37, { width: 350 })
      doc.fillColor('#667C71').font('Helvetica').fontSize(8).text('SISTEMA DE GESTÃO DE ORÇAMENTOS', left + 14, 53, { width: 350 })
      doc.fillColor('#173D34').font('Helvetica-Bold').fontSize(13).text('ORÇAMENTO', 400, 38, { width: 155, align: 'right' })
      doc.font('Helvetica').fontSize(9).fillColor('#667C71').text(`${data.code}  ·  Versão ${data.number}`, 380, 56, { width: 175, align: 'right' })
      doc.moveTo(left, 82).lineTo(right, 82).lineWidth(.7).strokeColor('#DCE8DF').stroke()
      let y = 95
      for (const [label, value] of [['IDENTIFICAÇÃO', data.identification], ['PROJETO', data.project], ['RESPONSÁVEL', data.responsible]] as const) {
        doc.font('Helvetica-Bold').fontSize(8).fillColor('#71877B').text(label, left, y, { width: 110 })
        doc.font('Helvetica').fontSize(9).fillColor('#263D33').text(value, 155, y, { width: 400 })
        y += Math.max(19, doc.heightOfString(value, { width: 400 }) + 7)
      }
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#71877B').text('DATA DE EMISSÃO', left, y, { width: 110 })
      doc.font('Helvetica').fontSize(9).fillColor('#263D33').text(new Date(data.issuedAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' }), 155, y, { width: 400 })
      doc.y = y + 28
    }
    function tableHeader() {
      const y = doc.y
      doc.roundedRect(left, y, right - left, 25, 4).fill('#176B58')
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#FFFFFF')
      ;['DESCRIÇÃO', 'FABRICANTE', 'MODELO', 'QTD.', 'VALOR UNIT.', 'SUBTOTAL'].forEach((label, i) => doc.text(label, columns[i]!.x, y + 8, { width: columns[i]!.width, align: i >= 3 ? 'right' : 'left', lineBreak: false }))
      doc.y = y + 30
    }
    function nextPage() { doc.addPage(); documentHeader(); tableHeader() }
    documentHeader(); tableHeader()
    for (const [index, line] of data.lines.entries()) {
      const values = [line.description, line.manufacturer || '—', line.model || '—', String(line.quantity), formatBRL(line.priceCents), formatBRL(Math.round(line.quantity * 10 * line.priceCents / 10))]
      doc.font('Helvetica').fontSize(8)
      const height = Math.max(18, ...values.map((value, i) => doc.heightOfString(value, { width: columns[i]!.width }))) + 12
      if (doc.y + height > bottom) nextPage()
      const y = doc.y
      if (index % 2 === 0) doc.rect(left, y, right - left, height).fill('#F5F9F6')
      doc.fillColor('#263D33').font('Helvetica').fontSize(8)
      values.forEach((value, i) => doc.text(value, columns[i]!.x, y + 6, { width: columns[i]!.width, align: i >= 3 ? 'right' : 'left' }))
      doc.y = y + height
    }
    if (doc.y + 145 > bottom) { doc.addPage(); documentHeader() }
    let y = doc.y + 18
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#173D34').text('RESUMO FINANCEIRO', 310, y, { width: 245 }); y += 22
    for (const [label, value] of [['Subtotal dos itens', data.subtotalCents], ['Valor adicional', data.additionalCents], ['TOTAL GERAL', data.totalCents]] as const) {
      doc.font(label === 'TOTAL GERAL' ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor(label === 'TOTAL GERAL' ? '#176B58' : '#263D33')
      doc.text(label, 310, y, { width: 130 }); doc.text(formatBRL(value), 445, y, { width: 110, align: 'right' }); y += 19
    }
    doc.font('Helvetica').fontSize(8).fillColor('#71877B').text('Assinatura do responsável: __________________________________', left, y + 25, { width: 300 })
    const pages = doc.bufferedPageRange()
    for (let i = 0; i < pages.count; i++) { doc.switchToPage(i); doc.moveTo(left, 765).lineTo(right, 765).strokeColor('#DCE8DF').stroke(); doc.font('Helvetica').fontSize(8).fillColor('#71877B').text('Gestão de Orçamentos · Polo de Inovação IFPB / Assert', left, 775, { width: 385, lineBreak: false }); doc.text(`Página ${i + 1} de ${pages.count}`, 430, 775, { width: 125, align: 'right', lineBreak: false }) }
    doc.end()
  })
}
