import { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useStockHistory } from '@/hooks/useStockHistory';
import { useSolvents } from '@/hooks/useSolvents';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { format } from 'date-fns';
import { TrendingUp, TrendingDown, Minus, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function StockHistory() {
  const [selectedSolvent, setSelectedSolvent] = useState<string>('all');
  const { solvents } = useSolvents();
  const { history, loading } = useStockHistory(selectedSolvent === 'all' ? undefined : selectedSolvent);
  const { toast } = useToast();

  const exportToCsv = () => {
    if (history.length === 0) {
      toast({ title: "No data", description: "No history data to export", variant: "destructive" });
      return;
    }

    const headers = ['Date', 'Solvent', 'Type', 'Change', 'New Total', 'Notes'];
    const rows = [...history].reverse().map(entry => [
      format(new Date(entry.created_at), 'yyyy-MM-dd HH:mm:ss'),
      entry.solvent_name || 'Unknown',
      entry.change_type,
      entry.quantity_change.toString(),
      entry.new_total.toString(),
      entry.notes || '',
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock-history-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    toast({ title: "Exported", description: "Stock history exported to CSV" });
  };

  const exportToPdf = () => {
    if (history.length === 0) {
      toast({ title: "No data", description: "No history data to export", variant: "destructive" });
      return;
    }

    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(18);
    doc.text('Stock History Report', 14, 22);
    
    // Subtitle
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on ${format(new Date(), 'MMM dd, yyyy HH:mm')}`, 14, 30);
    
    if (selectedSolvent !== 'all') {
      const solvent = solvents.find(s => s.id === selectedSolvent);
      doc.text(`Filtered by: ${solvent?.name || 'Unknown'}`, 14, 36);
    }

    // Table
    const tableData = [...history].reverse().map(entry => [
      format(new Date(entry.created_at), 'MMM dd, yyyy HH:mm'),
      entry.solvent_name || 'Unknown',
      entry.change_type,
      `${entry.quantity_change > 0 ? '+' : ''}${entry.quantity_change}`,
      entry.new_total.toString(),
      entry.notes || '-',
    ]);

    autoTable(doc, {
      head: [['Date', 'Solvent', 'Type', 'Change', 'New Total', 'Notes']],
      body: tableData,
      startY: selectedSolvent !== 'all' ? 42 : 36,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [59, 130, 246] },
    });

    doc.save(`stock-history-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    toast({ title: "Exported", description: "Stock history exported to PDF" });
  };

  // Prepare chart data - group by date and solvent
  const chartData = history.reduce((acc, entry) => {
    const date = format(new Date(entry.created_at), 'MMM dd');
    const existing = acc.find(d => d.date === date);
    
    if (existing) {
      existing[entry.solvent_name || 'Unknown'] = entry.new_total;
    } else {
      acc.push({
        date,
        [entry.solvent_name || 'Unknown']: entry.new_total,
      });
    }
    return acc;
  }, [] as Record<string, any>[]);

  const getChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (change < 0) return <TrendingDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-muted-foreground" />;
  };

  const getChangeTypeBadge = (type: string) => {
    switch (type) {
      case 'restock':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Restock</Badge>;
      case 'issue':
        return <Badge className="bg-orange-500/10 text-orange-500 border-orange-500/20">Issue</Badge>;
      case 'adjustment':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20">Adjustment</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  // Get unique solvent names for chart lines
  const solventNames = [...new Set(history.map(h => h.solvent_name))].filter(Boolean);
  const colors = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <DashboardLayout>
      <div className="space-y-6 p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Stock History</h1>
            <p className="text-muted-foreground">Track solvent quantity changes over time</p>
          </div>
          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={history.length === 0}>
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={exportToCsv}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToPdf}>
                  <FileText className="h-4 w-4 mr-2" />
                  Export as PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Select value={selectedSolvent} onValueChange={setSelectedSolvent}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by solvent" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Solvents</SelectItem>
                {solvents.map((solvent) => (
                  <SelectItem key={solvent.id} value={solvent.id}>
                    {solvent.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stock Level Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Stock Levels Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" className="text-muted-foreground" />
                  <YAxis className="text-muted-foreground" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }} 
                  />
                  <Legend />
                  {solventNames.map((name, index) => (
                    <Area
                      key={name}
                      type="monotone"
                      dataKey={name as string}
                      stroke={colors[index % colors.length]}
                      fill={colors[index % colors.length]}
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                {loading ? 'Loading...' : 'No stock history data available yet'}
              </div>
            )}
          </CardContent>
        </Card>

        {/* History Table */}
        <Card>
          <CardHeader>
            <CardTitle>Change Log</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Solvent</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead>New Total</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Loading...</TableCell>
                  </TableRow>
                ) : history.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      No stock changes recorded yet
                    </TableCell>
                  </TableRow>
                ) : (
                  [...history].reverse().map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{format(new Date(entry.created_at), 'MMM dd, yyyy HH:mm')}</TableCell>
                      <TableCell className="font-medium">{entry.solvent_name}</TableCell>
                      <TableCell>{getChangeTypeBadge(entry.change_type)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getChangeIcon(entry.quantity_change)}
                          <span className={entry.quantity_change > 0 ? 'text-green-500' : entry.quantity_change < 0 ? 'text-red-500' : ''}>
                            {entry.quantity_change > 0 ? '+' : ''}{entry.quantity_change}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{entry.new_total}</TableCell>
                      <TableCell className="text-muted-foreground">{entry.notes || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
