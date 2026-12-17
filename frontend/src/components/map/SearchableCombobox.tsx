import { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check } from 'lucide-react';

interface OptionItem {
  value: string;
  label: string;
}

interface SearchableComboboxProps {
  value: string;
  onChange: (value: string) => void;
  isDark: boolean;
  placeholder?: string;
  options: OptionItem[];
  disabled?: boolean;
}

export function SearchableCombobox({
  value,
  onChange,
  isDark,
  placeholder = 'Pilih...',
  options,
  disabled = false
}: SearchableComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative w-full text-xs" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-all ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        } ${
          isDark
            ? 'bg-[#0f172a] border-slate-700 text-slate-200 hover:border-amber-500/50'
            : 'bg-white border-slate-300 text-slate-700 hover:border-amber-500'
        } focus:outline-none focus:ring-2 focus:ring-amber-500/50`}
      >
        <span className="truncate flex-1 text-left">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={14} className={`shrink-0 ml-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
      </button>

      {isOpen && !disabled && (
        <div
          className={`absolute z-[9999] w-full mt-1 rounded-xl border shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 ${
            isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
          }`}
        >
          <div className="p-1.5">
            <div className={`flex items-center px-2 py-1 rounded-md border ${
              isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}>
              <Search size={13} className={isDark ? 'text-slate-500' : 'text-slate-400'} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari..."
                className="w-full bg-transparent border-none outline-none px-2 text-xs"
                autoFocus
              />
            </div>
          </div>
          
          <ul className={`max-h-[240px] overflow-y-auto scrollbar-thin ${
            isDark ? 'scrollbar-thumb-slate-600' : 'scrollbar-thumb-slate-300'
          }`}>
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected = value === opt.value;
                return (
                  <li
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`px-2.5 py-1.5 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                      isSelected
                        ? (isDark ? 'bg-amber-500/20 text-amber-400 font-bold' : 'bg-amber-50 text-amber-600 font-bold')
                        : (isDark ? 'hover:bg-slate-700 text-slate-300' : 'hover:bg-slate-100 text-slate-700')
                    }`}
                  >
                    <span className="whitespace-normal break-words">{opt.label}</span>
                    {isSelected && <Check size={13} />}
                  </li>
                );
              })
            ) : (
              <li className={`px-3 py-4 text-center text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Tidak ditemukan
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
