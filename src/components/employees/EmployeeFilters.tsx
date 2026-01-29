import { SearchInput } from '@/components/enterprise';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

interface EmployeeFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  department: string;
  onDepartmentChange: (value: string) => void;
  departments: string[];
}

export function EmployeeFilters({
  search,
  onSearchChange,
  department,
  onDepartmentChange,
  departments,
}: EmployeeFiltersProps) {
  const hasFilters = search || department;

  const clearFilters = () => {
    onSearchChange('');
    onDepartmentChange('');
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Search by name or email..."
        className="w-64"
      />
      
      <Select value={department} onValueChange={onDepartmentChange}>
        <SelectTrigger className="w-44 h-9 text-sm">
          <SelectValue placeholder="All Departments" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Departments</SelectItem>
          {departments.map(dept => (
            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={clearFilters}
        >
          <X className="h-3.5 w-3.5" />
          Clear filters
        </Button>
      )}
    </div>
  );
}
