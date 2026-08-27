import React from 'react';
import { X, FileText, Download, Printer, DollarSign } from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { generateBimReportData, exportBimReportToCSV } from '../engine/bimEngine';
import { exportBimReportToPDF } from '../engine/pdfExporter';

interface BimReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  engine: CadCanvasEngine | null;
}

export const BimReportModal: React.FC<BimReportModalProps> = ({
  isOpen,
  onClose,
  engine
}) => {
  if (!isOpen || !engine) return null;

  const report = generateBimReportData(
    engine.chains,
    engine.chainProperties,
    engine.hostedObjs,
    engine.floors,
    engine.items
  );

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-cyan-600/20 border border-cyan-500/30 rounded-lg">
              <FileText className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-100 text-sm">Relatório Quantitativo BIM & Orçamento</h3>
              <p className="text-xs text-zinc-400">Extração automatizada de quantitativos, materiais e custos</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded text-zinc-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Table Content */}
        <div className="p-6 flex-1 overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse font-sans">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[10px] font-semibold bg-zinc-950">
                <th className="py-2.5 px-3">Elemento</th>
                <th className="py-2.5 px-3">Tipo IFC</th>
                <th className="py-2.5 px-3">Material</th>
                <th className="py-2.5 px-3 text-right">Qtd / Área</th>
                <th className="py-2.5 px-3 text-right">Custo Unit.</th>
                <th className="py-2.5 px-3 text-right">Total (R$)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {report.rows.map((row, i) => (
                <tr key={i} className="hover:bg-zinc-800/40 text-zinc-300">
                  <td className="py-2.5 px-3 font-medium text-zinc-200">{row.element}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-cyan-400">{row.ifcType}</td>
                  <td className="py-2.5 px-3">{row.material}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{row.quantity}</td>
                  <td className="py-2.5 px-3 text-right font-mono">R$ {row.unitCost.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-400 font-semibold">
                    R$ {row.totalCost.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary Footer */}
        <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <span className="text-xs text-zinc-400">Orçamento Estimado:</span>
            <span className="text-base font-bold font-mono text-emerald-400">
              R$ {report.totalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => exportBimReportToCSV(report)}
              className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-xs font-medium border border-zinc-700 transition-colors"
            >
              <Download className="w-4 h-4 text-cyan-400" /> Exportar CSV
            </button>
            <button
              onClick={() => exportBimReportToPDF(report, 'Projeto WebCAD')}
              className="flex items-center gap-2 px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-zinc-950 rounded text-xs font-bold transition-colors shadow-md shadow-amber-950"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-zinc-950 rounded text-xs font-semibold transition-colors"
            >
              <Printer className="w-4 h-4" /> Imprimir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
