import { useState } from 'react';
import Button from '../ui/Button';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterField {
  name: string;
  label: string;
  type: 'select' | 'text' | 'date';
  options?: FilterOption[];
  placeholder?: string;
}

interface FilterPanelProps {
  fields: FilterField[];
  onFilterChange: (filters: Record<string, string>) => void;
  onClear?: () => void;
  className?: string;
}

export default function FilterPanel({
  fields,
  onFilterChange,
  onClear,
  className = '',
}: FilterPanelProps) {
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleChange = (name: string, value: string) => {
    const newFilters = { ...filters, [name]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleClear = () => {
    setFilters({});
    onClear?.();
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className={`bg-white border border-gray-200 rounded-2xl p-4 shadow-sm ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {fields.map((field) => (
          <div key={field.name}>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {field.label}
            </label>
            {field.type === 'select' ? (
              <select
                value={filters[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All {field.label}</option>
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'text' ? (
              <input
                type="text"
                placeholder={field.placeholder || `Search ${field.label}...`}
                value={filters[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            ) : (
              <input
                type="date"
                value={filters[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            )}
          </div>
        ))}
        {hasActiveFilters && (
          <div className="flex items-end">
            <Button variant="secondary" onClick={handleClear} className="w-full">
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}: SearchBarProps) {
  return (
    <div className={`relative ${className}`}>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
    </div>
  );
}

interface ToggleFilterProps {
  label: string;
  active: boolean;
  onToggle: () => void;
  variant?: 'primary' | 'secondary';
}

export function ToggleFilter({
  label,
  active,
  onToggle,
  variant = 'secondary',
}: ToggleFilterProps) {
  return (
    <button
      onClick={onToggle}
      className={`flex items-center gap-2 px-4 py-2 border rounded-xl text-sm hover:bg-gray-50 ${
        active
          ? 'bg-primary text-white hover:bg-primary/90 border-primary'
          : variant === 'primary'
          ? 'bg-white border-gray-200'
          : 'bg-white border-gray-200'
      }`}
    >
      {label}
    </button>
  );
}
