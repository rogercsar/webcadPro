import { WallChain, HostedObject, FloorPolygon, ItemObject, BimMetadata } from '../lib/types';

export interface BimReportRow {
  element: string;
  ifcType: string;
  material: string;
  quantity: string;
  unitCost: number;
  totalCost: number;
}

export interface BimReportSummary {
  rows: BimReportRow[];
  totalCost: number;
}

/**
 * Calculates quantitative takeoffs and financial budget report from BIM project data.
 */
export function generateBimReportData(
  chains: WallChain[],
  chainProperties: Record<number, { height: number; thickness: number }>,
  hostedObjs: HostedObject[],
  floors: FloorPolygon[],
  items: ItemObject[]
): BimReportSummary {
  const rows: BimReportRow[] = [];
  let totalCost = 0;

  // 1. WALLS
  chains.forEach((chain, idx) => {
    let len = 0;
    for (let i = 0; i < chain.length - 1; i++) {
      len += Math.hypot(chain[i + 1].x - chain[i].x, chain[i + 1].y - chain[i].y);
    }
    if (len < 0.01) return;

    const props = chainProperties[idx] || { height: 2.8, thickness: 0.2 };
    const grossArea = len * (props.height || 2.8);
    const unitCost = 95.0; // R$/m² wall masonry
    const cost = grossArea * unitCost;
    totalCost += cost;

    rows.push({
      element: `Parede (Chain ${idx + 1})`,
      ifcType: 'IfcWallStandardCase',
      material: 'Alvenaria / Concreto',
      quantity: `${grossArea.toFixed(2)} m²`,
      unitCost,
      totalCost: cost
    });
  });

  // 2. FLOORS
  floors.forEach((fl, idx) => {
    const w = Math.abs(fl.x2 - fl.x1);
    const h = Math.abs(fl.y2 - fl.y1);
    const area = w * h;
    const unitCost = fl.type === 'TILE' ? 120.0 : fl.type === 'GRASS' ? 45.0 : 180.0;
    const cost = area * unitCost;
    totalCost += cost;

    rows.push({
      element: `Piso (${fl.label || fl.type})`,
      ifcType: 'IfcSlab',
      material: fl.type,
      quantity: `${area.toFixed(2)} m²`,
      unitCost,
      totalCost: cost
    });
  });

  // 3. FURNITURE & VEGETATION
  const groupedItems: Record<string, { count: number; unitCost: number; ifcType: string }> = {};

  items.forEach((it) => {
    const t = it.type;
    const isVeg = t === 'TREE' || t === 'FLOWER';
    const ifcType = isVeg ? 'IfcGeographicElement' : 'IfcFurnishingElement';
    const unitCost = t === 'TREE' ? 150 : t === 'FLOWER' ? 35 : 300;

    if (!groupedItems[t]) {
      groupedItems[t] = { count: 0, unitCost, ifcType };
    }
    groupedItems[t].count++;
  });

  Object.entries(groupedItems).forEach(([type, data]) => {
    const cost = data.count * data.unitCost;
    totalCost += cost;

    rows.push({
      element: `Item / Asset: ${type}`,
      ifcType: data.ifcType,
      material: type === 'TREE' ? 'Vegetação Natural' : 'Mobiliário',
      quantity: `${data.count} un`,
      unitCost: data.unitCost,
      totalCost: cost
    });
  });

  return { rows, totalCost };
}

/**
 * Converts BIM Report Data into downloadable CSV string.
 */
export function exportBimReportToCSV(summary: BimReportSummary): void {
  let csvContent = 'Elemento;Tipo IFC;Material;Quantidade;Custo Unit. (R$);Total (R$)\n';

  summary.rows.forEach((r) => {
    csvContent += `"${r.element}";"${r.ifcType}";"${r.material}";"${r.quantity}";"${r.unitCost.toFixed(
      2
    )}";"${r.totalCost.toFixed(2)}"\n`;
  });

  csvContent += `\n"CUSTO TOTAL DO PROJETO";"";"";"";"";"${summary.totalCost.toFixed(2)}"\n`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `relatorio_bim_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
