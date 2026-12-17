import { useState, useEffect } from 'react';
import { Search, X, ChevronRight } from 'lucide-react';
import { useSearchWilayah } from '@/services';
import type { WilayahFeature } from '@/types';

const SEARCH_PLACEHOLDERS = [
  'Cari Kabupaten Way Kanan...',
  'Cari Kecamatan Suka Maju...',
  'Cari Desa Sumber Agung...',
  'Cari wilayah anda...',
];

export function SearchComponent({ onSelect, isDark = true }: { onSelect: (f: WilayahFeature) => void, isDark?: boolean }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const { data: results } = useSearchWilayah(debouncedQuery);

  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex(prev => (prev + 1) % SEARCH_PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSearchClick = () => {
    if (results && results.length > 0 && results[0]) {
      onSelect(results[0]);
      setQuery('');
    }
  };

  return (
    <div className="relative z-50 w-full mb-3 group">
      <div className={`flex items-center border rounded-[12px] px-3.5 py-1.5 h-[42px] focus-within:ring-2 focus-within:ring-amber-400 focus-within:border-amber-400 transition-all shadow-inner ${isDark ? 'bg-[#142A55] border-slate-700/50 shadow-black/20' : 'bg-white border-slate-200 shadow-slate-200/50'}`}>
        <Search size={15} className={`${isDark ? 'text-slate-400' : 'text-slate-500'} mr-2.5 shrink-0`} />
        <input 
          type="text" 
          className={`bg-transparent border-none focus:outline-none text-[13px] w-full font-medium ${isDark ? 'text-white placeholder-slate-500' : 'text-slate-800 placeholder-slate-400'} transition-all`}
          placeholder={SEARCH_PLACEHOLDERS[placeholderIndex]}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
        />
        {query && <X size={15} className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'} cursor-pointer mx-1.5 shrink-0`} onClick={() => setQuery('')} />}
        <button onClick={handleSearchClick} className={`ml-2 h-[34px] px-4 rounded-lg text-[12px] font-bold transition-colors flex items-center justify-center shrink-0 ${isDark ? 'bg-amber-500 text-[#142A55] hover:bg-amber-400' : 'bg-[#003399] text-white hover:bg-amber-500'} shadow-md`}>
          CARI
        </button>
      </div>
      {query.length >= 2 && results && results.length > 0 && (
        <div className={`absolute top-full left-0 mt-2 w-full backdrop-blur-md shadow-xl border rounded-xl max-h-64 overflow-y-auto ${isDark ? 'bg-[#142A55]/95 shadow-black/50 border-slate-700' : 'bg-white/95 shadow-slate-300/50 border-slate-200'}`}>
          {results.map(r => {
            const props = r.properties as any;
            return (
            <div 
              key={r.id} 
              className={`p-2.5 cursor-pointer text-xs border-b last:border-0 transition-colors flex items-center justify-between group/item ${isDark ? 'hover:bg-[#1a365d] border-slate-700/50' : 'hover:bg-slate-100 border-slate-100'}`}
              onClick={() => {
                onSelect(r);
                setQuery('');
              }}
            >
              <div>
                <div className={`font-bold text-xs ${isDark ? 'text-white' : 'text-slate-800'}`}>{props.reference?.nama || ''}</div>
                <div className={`text-[9.5px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  <span className={`uppercase tracking-widest font-bold ${isDark ? 'text-amber-500' : 'text-amber-600'}`}>{props.reference?.level || ''}</span>
                  {props.hierarchy?.nama_kabupaten ? ` • ${props.hierarchy.nama_kabupaten}` : ''}
                </div>
              </div>
              <ChevronRight size={14} className={`opacity-0 group-hover/item:opacity-100 transition-all transform translate-x-[-10px] group-hover/item:translate-x-0 ${isDark ? 'text-amber-500' : 'text-amber-600'}`} />
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
