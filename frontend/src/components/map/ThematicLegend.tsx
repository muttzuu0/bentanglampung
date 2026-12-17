import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ThematicClassification } from './ThematicEngine';

export function ThematicLegend({ 
  classification, 
  label,
  mode = 'wilayah'
}: { 
  classification: ThematicClassification; 
  label: string;
  mode?: 'webgis' | 'wilayah';
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isWebGIS = mode === 'webgis';

  if (classification.breaks.length === 0) return null;

  const compactWidth = isWebGIS ? 'w-[220px]' : 'w-[240px]';
  const expandedWidth = isWebGIS ? 'w-[300px]' : 'w-[320px]';

  return (
    <div className={`absolute bottom-4 right-4 z-[999] bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm rounded-xl shadow-lg border border-slate-200 dark:border-slate-700/30 transition-all ${isExpanded ? expandedWidth : compactWidth}`}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-3 py-2 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors rounded-t-xl"
        aria-expanded={isExpanded}
        aria-controls="legend-content"
      >
        <div className="text-left min-w-0 flex-1">
          <h4 className="font-bold text-slate-800 dark:text-slate-200 text-[13px] leading-snug truncate">
            {label}
          </h4>
          {!isExpanded && (
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              {classification.breaks.length} kelas
            </p>
          )}
        </div>
        <div className="shrink-0 ml-2">
          {isExpanded ? (
            <ChevronUp size={16} className="text-slate-600 dark:text-slate-400" />
          ) : (
            <ChevronDown size={16} className="text-slate-600 dark:text-slate-400" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div id="legend-content" className="px-3 pb-3 pt-1 border-t border-slate-200 dark:border-slate-700/30 max-h-[280px] overflow-y-auto">
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2">
            Satuan: {classification.unit || '-'}
          </p>

          <ul className="space-y-1">
            {classification.breaks.map((b, i) => (
              <li key={i} className="flex items-center">
                <span 
                  className="w-2.5 h-2.5 border border-slate-300 dark:border-slate-600 rounded-[2px] mr-2 shrink-0" 
                  style={{ backgroundColor: b.color }} 
                />
                <span className="text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                  {b.categoryLabel
                    ? b.categoryLabel
                    : Math.abs(b.max - b.min) < 1e-6
                      ? b.min.toLocaleString('id-ID', { maximumFractionDigits: 2 })
                      : `${b.min.toLocaleString('id-ID', { maximumFractionDigits: 2 })} – ${b.max.toLocaleString('id-ID', { maximumFractionDigits: 2 })}`}
                </span>
              </li>
            ))}
            <li className="flex items-center mt-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700/30">
              <span className="w-2.5 h-2.5 bg-slate-300 dark:bg-slate-600 border border-slate-400 dark:border-slate-500 rounded-[2px] mr-2 shrink-0" />
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                Belum ada data
              </span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}