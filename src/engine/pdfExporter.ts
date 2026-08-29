import { jsPDF } from 'jspdf';
import { BimReportSummary, generateBimReportData } from './bimEngine';
import { WallChain, HostedObject, FloorPolygon, ItemObject, WireOrPipe } from '../lib/types';

export interface PDFExportOptions {
  filename?: string;
}

/**
 * Generates and downloads a complete Project Details PDF document.
 */
export function exportProjectToPDF(
  cadData: {
    chains?: WallChain[];
    chainProperties?: Record<number, { height: number; thickness: number }>;
    hostedObjs?: HostedObject[];
    floors?: FloorPolygon[];
    items?: ItemObject[];
    wiresPipes?: WireOrPipe[];
  },
  projectName: string = 'Projeto WebCAD',
  options: PDFExportOptions = {}
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const chains = cadData?.chains || [];
  const chainProperties = cadData?.chainProperties || {};
  const hostedObjs = cadData?.hostedObjs || [];
  const floors = cadData?.floors || [];
  const items = cadData?.items || [];

  // Calculate project statistics
  let totalFloorArea = 0;
  floors.forEach((f) => {
    const area = Math.abs((f.x2 - f.x1) * (f.y2 - f.y1));
    totalFloorArea += area;
  });
  if (totalFloorArea === 0 && chains.length > 0) {
    totalFloorArea = chains.length * 15;
  }

  let totalWallLength = 0;
  chains.forEach((chain) => {
    for (let i = 0; i < chain.length - 1; i++) {
      totalWallLength += Math.hypot(chain[i + 1].x - chain[i].x, chain[i + 1].y - chain[i].y);
    }
  });

  const bimReport = generateBimReportData(
    chains,
    chainProperties,
    hostedObjs,
    floors,
    items
  );

  const dateStr = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // Color Palette
  const primaryColor = [15, 23, 42]; // Slate 900
  const accentColor = [6, 182, 212]; // Cyan 500
  const textColor = [51, 65, 85]; // Slate 700
  const lightBg = [241, 245, 249]; // Slate 100

  // 1. Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('WebCAD Pro', 14, 16);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text('DOCUMENTAÇÃO TÉCNICA E ORÇAMENTÁRIA DO PROJETO', 14, 23);

  doc.setTextColor(200, 200, 200);
  doc.setFontSize(9);
  doc.text(`Emissão: ${dateStr}`, 196, 16, { align: 'right' });

  let y = 42;

  // 2. Project Title Card
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.roundedRect(14, y, 182, 24, 2, 2, 'F');

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(projectName, 18, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text(`Área Projetada: ${totalFloorArea.toFixed(1)} m²  |  Ambientes: ${floors.length || chains.length || 1}  |  Paredes: ${chains.length} trechos  |  Elementos 3D: ${items.length + hostedObjs.length}`, 18, y + 18);

  y += 32;

  // 3. Section: Resumo Estrutural & Arquitetônico
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('1. Resumo Estrutural e Arquitetônico', 14, y);
  y += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);
  y += 6;

  // Stats Grid
  const colW = 43;
  const stats = [
    { label: 'Área Total', val: `${totalFloorArea.toFixed(1)} m²` },
    { label: 'Extensão Paredes', val: `${totalWallLength.toFixed(1)} m` },
    { label: 'Ambientes/Cômodos', val: `${floors.length || 1}` },
    { label: 'Custo Est. BIM', val: `R$ ${bimReport.totalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` }
  ];

  stats.forEach((st, idx) => {
    const x = 14 + idx * colW + idx * 3;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, y, colW, 16, 1, 1, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(st.label, x + 4, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(st.val, x + 4, y + 12);
  });

  y += 24;

  // 4. Section: Ambientes e Revestimentos (Floors Table)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('2. Especificação dos Ambientes (Pisos e Cômodos)', 14, y);
  y += 4;
  doc.line(14, y, 196, y);
  y += 6;

  // Table Header
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Ambiente / Cômodo', 18, y + 5);
  doc.text('Tipo de Revestimento', 90, y + 5);
  doc.text('Área Estimada', 160, y + 5, { align: 'right' });

  y += 7;

  if (floors.length === 0) {
    doc.setFillColor(255, 255, 255);
    doc.rect(14, y, 182, 8, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text('Ambiente Principal (Planta Geral)', 18, y + 5.5);
    doc.text('Padrão Alvenaria / Concreto', 90, y + 5.5);
    doc.text(`${totalFloorArea.toFixed(1)} m²`, 160, y + 5.5, { align: 'right' });
    y += 8;
  } else {
    floors.forEach((fl, idx) => {
      if (y > 265) {
        doc.addPage();
        y = 20;
      }
      const area = Math.abs((fl.x2 - fl.x1) * (fl.y2 - fl.y1));
      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(14, y, 182, 7, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text(fl.label || `Cômodo ${idx + 1}`, 18, y + 5);
      doc.text(fl.type || 'Padrão TILE', 90, y + 5);
      doc.text(`${area.toFixed(2)} m²`, 160, y + 5, { align: 'right' });
      y += 7;
    });
  }

  y += 8;

  // 5. Section: Quantitativo e Orçamento BIM
  if (y > 230) {
    doc.addPage();
    y = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('3. Relatório Quantitativo e Orçamento BIM', 14, y);
  y += 4;
  doc.line(14, y, 196, y);
  y += 6;

  // BIM Table Header
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('Elemento', 18, y + 5);
  doc.text('Tipo IFC', 70, y + 5);
  doc.text('Material', 115, y + 5);
  doc.text('Qtd', 150, y + 5, { align: 'right' });
  doc.text('Total (R$)', 190, y + 5, { align: 'right' });

  y += 7;

  bimReport.rows.forEach((row, idx) => {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(14, y, 182, 6.5, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text(row.element.substring(0, 30), 18, y + 4.5);
    doc.text(row.ifcType.substring(0, 22), 70, y + 4.5);
    doc.text(row.material.substring(0, 20), 115, y + 4.5);
    doc.text(row.quantity, 150, y + 4.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(`R$ ${row.totalCost.toFixed(2)}`, 190, y + 4.5, { align: 'right' });
    y += 6.5;
  });

  // Total Cost Bar
  if (y > 265) {
    doc.addPage();
    y = 20;
  }
  y += 3;
  doc.setFillColor(236, 253, 245); // Emerald 50
  doc.setDrawColor(16, 185, 129); // Emerald 500
  doc.roundedRect(14, y, 182, 10, 1, 1, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(6, 95, 70); // Emerald 800
  doc.text('CUSTO TOTAL ESTIMADO DO PROJETO:', 18, y + 6.5);
  doc.setFontSize(11);
  doc.text(`R$ ${bimReport.totalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 190, y + 6.5, { align: 'right' });

  // 6. Footer (Page numbers)
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('WebCAD Pro - Plataforma Avançada de Modelagem CAD/BIM 2D & 3D', 14, 287);
    doc.text(`Página ${i} de ${totalPages}`, 196, 287, { align: 'right' });
  }

  // Trigger browser download
  const sanitizeName = projectName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filename = options.filename || `${sanitizeName}_especificacao.pdf`;
  doc.save(filename);
}

/**
 * Generates and downloads a dedicated BIM Quantitative Report PDF.
 */
export function exportBimReportToPDF(
  summary: BimReportSummary,
  projectName: string = 'Projeto WebCAD',
  options: PDFExportOptions = {}
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const dateStr = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const primaryColor = [15, 23, 42];
  const accentColor = [6, 182, 212];
  const textColor = [51, 65, 85];

  // Header
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('WebCAD Pro - Relatório BIM', 14, 15);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text('EXTRAÇÃO AUTOMATIZADA DE QUANTITATIVOS E MATERIAIS', 14, 22);

  doc.setTextColor(200, 200, 200);
  doc.setFontSize(8.5);
  doc.text(`Data: ${dateStr}`, 196, 15, { align: 'right' });
  doc.text(`Projeto: ${projectName}`, 196, 22, { align: 'right' });

  let y = 40;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('Quadro Demonstrativo de Orçamento e IFC', 14, y);
  y += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);
  y += 6;

  // Table Header
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('Elemento', 18, y + 5);
  doc.text('Tipo IFC', 65, y + 5);
  doc.text('Material', 105, y + 5);
  doc.text('Qtd / Área', 140, y + 5, { align: 'right' });
  doc.text('Custo Unit.', 168, y + 5, { align: 'right' });
  doc.text('Total (R$)', 192, y + 5, { align: 'right' });

  y += 7;

  summary.rows.forEach((row, idx) => {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(14, y, 182, 6.5, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text(row.element.substring(0, 26), 18, y + 4.5);
    doc.text(row.ifcType.substring(0, 20), 65, y + 4.5);
    doc.text(row.material.substring(0, 18), 105, y + 4.5);
    doc.text(row.quantity, 140, y + 4.5, { align: 'right' });
    doc.text(`R$ ${row.unitCost.toFixed(2)}`, 168, y + 4.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(`R$ ${row.totalCost.toFixed(2)}`, 192, y + 4.5, { align: 'right' });
    y += 6.5;
  });

  // Total Box
  if (y > 265) {
    doc.addPage();
    y = 20;
  }
  y += 4;
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(14, y, 182, 10, 1, 1, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(6, 95, 70);
  doc.text('ORÇAMENTO TOTAL ESTIMADO:', 18, y + 6.5);
  doc.setFontSize(11);
  doc.text(`R$ ${summary.totalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 192, y + 6.5, { align: 'right' });

  // Page Numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('WebCAD Pro - Relatório Estruturado BIM e IFC', 14, 287);
    doc.text(`Página ${i} de ${totalPages}`, 196, 287, { align: 'right' });
  }

  const sanitizeName = projectName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filename = options.filename || `relatorio_bim_${sanitizeName}.pdf`;
  doc.save(filename);
}

/**
 * Plots an exact 1:1 Architectural Sheet Layout to PDF (ABNT standard)
 */
export function plotSheetToPDF(
  sheet: any,
  cadData: {
    chains?: any[];
    chainProperties?: Record<number, { height: number; thickness: number }>;
    hostedObjs?: any[];
    floors?: any[];
    items?: any[];
    lines?: any[];
    polylines?: any[];
    circles?: any[];
    arcs?: any[];
    hatches?: any[];
    dimensions?: any[];
    annotations?: any[];
  }
): void {
  const paperFormat = (sheet.size || 'A1').toLowerCase();
  const orientation = (sheet.orientation || 'LANDSCAPE').toLowerCase() === 'portrait' ? 'portrait' : 'landscape';

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: paperFormat
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const m = sheet.margins || { top: 10, bottom: 10, left: 25, right: 10 };

  // 1. Technical Margin Border (ABNT: 25mm left, 10mm others)
  doc.setDrawColor(15, 23, 42); // Black / Dark slate
  doc.setLineWidth(0.6);
  doc.rect(m.left, m.top, pageWidth - m.left - m.right, pageHeight - m.top - m.bottom);

  // 2. Render Viewports on Sheet
  const viewports = sheet.viewports || [];
  viewports.forEach((vp: any) => {
    // Viewport position in mm on sheet
    const vpX = vp.x;
    const vpY = vp.y;
    const vpW = vp.width;
    const vpH = vp.height;
    const scaleRatio = vp.scaleRatio || 50;
    const target = vp.targetPoint || { x: 5, y: 5 };

    // Viewport Border
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.3);
    doc.rect(vpX, vpY, vpW, vpH);

    // Coordinate conversion: 1m in model at 1:50 scale = (1000 / 50) = 20 mm on paper
    const mmPerMeter = 1000 / scaleRatio;
    const vpCenterX = vpX + vpW / 2;
    const vpCenterY = vpY + vpH / 2;

    const toSheetX = (x: number) => vpCenterX + (x - target.x) * mmPerMeter;
    const toSheetY = (y: number) => vpCenterY + (y - target.y) * mmPerMeter;

    const isInsideVp = (x: number, y: number) =>
      x >= vpX && x <= vpX + vpW && y >= vpY && y <= vpY + vpH;

    // Draw Walls
    const chains = cadData.chains || [];
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.5);
    chains.forEach((ch: any[]) => {
      for (let i = 0; i < ch.length - 1; i++) {
        const x1 = toSheetX(ch[i].x);
        const y1 = toSheetY(ch[i].y);
        const x2 = toSheetX(ch[i + 1].x);
        const y2 = toSheetY(ch[i + 1].y);
        if (isInsideVp(x1, y1) || isInsideVp(x2, y2)) {
          doc.line(x1, y1, x2, y2);
        }
      }
    });

    // Draw 2D Lines
    const lines = cadData.lines || [];
    doc.setLineWidth(0.25);
    lines.forEach((l: any) => {
      const x1 = toSheetX(l.x1);
      const y1 = toSheetY(l.y1);
      const x2 = toSheetX(l.x2);
      const y2 = toSheetY(l.y2);
      if (isInsideVp(x1, y1) || isInsideVp(x2, y2)) {
        doc.line(x1, y1, x2, y2);
      }
    });

    // Draw Dimensions (Cotas)
    const dimensions = cadData.dimensions || [];
    doc.setDrawColor(217, 119, 6); // Amber
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(7);
    dimensions.forEach((dim: any) => {
      const x1 = toSheetX(dim.p1.x);
      const y1 = toSheetY(dim.p1.y);
      const x2 = toSheetX(dim.p2.x);
      const y2 = toSheetY(dim.p2.y);
      if (isInsideVp(x1, y1) || isInsideVp(x2, y2)) {
        doc.line(x1, y1, x2, y2);
        // Ticks 45
        doc.line(x1 - 1, y1 + 1, x1 + 1, y1 - 1);
        doc.line(x2 - 1, y2 + 1, x2 + 1, y2 - 1);
        doc.text(dim.text || '', (x1 + x2) / 2, (y1 + y2) / 2 - 1, { align: 'center' });
      }
    });

    // Viewport Scale Label
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(`ESCALA ${vp.scaleName || '1:' + scaleRatio}`, vpX + 2, vpY + vpH + 4);
  });

  // 3. ABNT Title Block / Carimbo (Selo Técnico)
  const tb = sheet.titleBlockData || {};
  const tbW = 175;
  const tbH = 60;
  const tbX = pageWidth - m.right - tbW;
  const tbY = pageHeight - m.bottom - tbH;

  // Title Block Outer Frame
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.rect(tbX, tbY, tbW, tbH);

  // Dividers
  const y1 = tbY + 20;
  const y2 = tbY + 40;
  doc.line(tbX, y1, tbX + tbW, y1);
  doc.line(tbX, y2, tbX + tbW, y2);

  const xMid = tbX + 115;
  doc.line(xMid, y1, xMid, tbY + tbH);

  // Texts in Carimbo
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(tb.projectTitle || 'Projeto Arquitetônico', tbX + 4, tbY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`CLIENTE: ${tb.clientName || 'Cliente'}`, tbX + 4, tbY + 14);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(`AUTOR: ${tb.authorName || 'Autor do Projeto'}`, tbX + 4, y1 + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(`REGISTRO: ${tb.technicalReg || 'CAU/CREA'}`, tbX + 4, y1 + 13);

  doc.text(`CONTEÚDO: ${tb.contentDescription || 'Plantas, Cortes e Detalhes'}`, tbX + 4, y2 + 8);

  doc.text(`DATA: ${tb.date || new Date().toLocaleDateString('pt-BR')}`, xMid + 4, y1 + 6);
  doc.text(`ESCALA: ${tb.scaleText || 'Indicada'}`, xMid + 4, y1 + 13);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`PRANCHA ${tb.sheetNumber || '01'}/${tb.sheetTotal || '01'}`, xMid + 4, y2 + 10);

  const cleanName = (sheet.name || 'Prancha').replace(/[^a-zA-Z0-9._-]/g, '_');
  doc.save(`${cleanName}_plot.pdf`);
}
