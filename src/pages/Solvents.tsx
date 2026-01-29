import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSolvents, Solvent } from '@/hooks/useSolvents';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Loader2, Search, Beaker, ArrowLeftRight } from 'lucide-react';

const COMMON_SOLVENTS = [
  "Acetone",
  "Acetonitrile",
  "Chloroform",
  "Dichloromethane (DCM)",
  "Diethyl Ether",
  "Dimethyl Sulfoxide (DMSO)",
  "Dimethylformamide (DMF)",
  "Ethanol",
  "Ethyl Acetate",
  "Hexane",
  "Hydrochloric Acid",
  "Isopropyl Alcohol (IPA)",
  "Methanol",
  "Nitric Acid",
  "Sulfuric Acid",
  "Tetrahydrofuran (THF)",
  "Toluene",
  "Xylene"
];

export default function Solvents() {
  const { isAdmin, isHrAdmin, isStoreIncharge } = useAuth();
  const { solvents, loading, addSolvent, updateSolvent, deleteSolvent } = useSolvents();
  const [search, setSearch] = useState('');
  const [editingSolvent, setEditingSolvent] = useState<Solvent | null>(null);

  const canManage = isAdmin || isHrAdmin || isStoreIncharge;

  const filteredSolvents = solvents.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Solvent Stock Management</h1>
            <p className="text-muted-foreground">Manage inventory and track available quantities</p>
          </div>
          {canManage && <SolventDialog onSubmit={addSolvent} />}
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Solvents Inventory</CardTitle>
                <CardDescription>{solvents.length} solvents in stock</CardDescription>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search solvents..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredSolvents.length === 0 ? (
              <div className="text-center py-12">
                <Beaker className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No solvents found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead className="text-right">Total Qty</TableHead>
                      <TableHead className="text-right">Available</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Status</TableHead>
                      {canManage && <TableHead className="text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSolvents.map(solvent => {
                      const available = solvent.available_quantity || 0;
                      const percent = solvent.total_quantity > 0 ? (available / solvent.total_quantity) * 100 : 0;
                      return (
                        <TableRow key={solvent.id}>
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span>{solvent.name}</span>
                              {solvent.description && <span className="text-xs text-muted-foreground">{solvent.description}</span>}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{solvent.code}</TableCell>
                          <TableCell className="text-right">{solvent.total_quantity.toFixed(2)}</TableCell>
                          <TableCell className="text-right font-medium">{available.toFixed(2)}</TableCell>
                          <TableCell>{solvent.unit}</TableCell>
                          <TableCell>
                            <Badge variant={percent > 30 ? 'default' : percent > 10 ? 'secondary' : 'destructive'}>
                              {percent > 30 ? 'Good' : percent > 10 ? 'Low' : 'Critical'}
                            </Badge>
                          </TableCell>
                          {canManage && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button size="icon" variant="ghost" onClick={() => setEditingSolvent(solvent)}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Solvent?</AlertDialogTitle>
                                      <AlertDialogDescription>This will permanently delete {solvent.name}. This action cannot be undone.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => deleteSolvent(solvent.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        {editingSolvent && (
          <SolventDialog
            solvent={editingSolvent}
            open={!!editingSolvent}
            onOpenChange={(open) => !open && setEditingSolvent(null)}
            onSubmit={async (data) => {
              await updateSolvent(editingSolvent.id, data);
              setEditingSolvent(null);
              return { error: null };
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}

function SolventDialog({
  solvent,
  open,
  onOpenChange,
  onSubmit,
}: {
  solvent?: Solvent;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSubmit: (data: Omit<Solvent, 'id' | 'created_at' | 'updated_at' | 'available_quantity'>) => Promise<{ error: Error | null }>;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const setIsOpen = onOpenChange ?? setInternalOpen;

  const [name, setName] = useState(solvent?.name || '');
  // Code is auto-generated or optional now
  const [code, setCode] = useState(solvent?.code || 'N/A');
  const [totalQuantity, setTotalQuantity] = useState(solvent?.total_quantity?.toString() || '');
  const [unit, setUnit] = useState(solvent?.unit || 'kg');
  const [lowStockThreshold, setLowStockThreshold] = useState(solvent?.low_stock_threshold?.toString() || '50');
  const [description, setDescription] = useState(solvent?.description || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name || !totalQuantity) return;
    setLoading(true);
    const { error } = await onSubmit({
      name,
      code: code || `SOL-${Math.floor(Math.random() * 1000)}`, // Fallback code
      total_quantity: parseFloat(totalQuantity),
      unit,
      low_stock_threshold: lowStockThreshold ? parseFloat(lowStockThreshold) : 50,
      description: description || null,
    });
    setLoading(false);
    if (!error) {
      setIsOpen(false);
      if (!solvent) {
        setName('');
        setCode('');
        setTotalQuantity('');
        setUnit('kg');
        setLowStockThreshold('50');
        setDescription('');
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {!solvent && (
        <DialogTrigger asChild>
          <Button className="bg-orange-600 hover:bg-orange-700 shadow-lg shadow-orange-200"><Plus className="h-4 w-4 mr-2" /> Add Solvent</Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{solvent ? 'Edit Solvent' : 'Add New Solvent'}</DialogTitle>
          <DialogDescription>{solvent ? 'Update solvent details' : 'Add a new solvent to the inventory'}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Name *</Label>
            {solvent ? (
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Methanol" />
            ) : (
              <div className="flex gap-2">
                <div className="flex-1">
                  <Select
                    value={COMMON_SOLVENTS.includes(name) ? name : (name ? 'other' : '')}
                    onValueChange={(val) => {
                      if (val === 'other') {
                        setName('');
                      } else {
                        setName(val);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select solvent" />
                    </SelectTrigger>
                    <SelectContent>
                      {COMMON_SOLVENTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      <SelectItem value="other">Other (Custom)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {(!COMMON_SOLVENTS.includes(name) && name !== '') && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setName('')}
                    title="Clear selection"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )}
            {!COMMON_SOLVENTS.includes(name) && !solvent && (
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter custom name..."
                className="mt-2"
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Total Quantity *</Label>
              <Input type="number" step="0.01" value={totalQuantity} onChange={e => setTotalQuantity(e.target.value)} placeholder="100.00" />
            </div>
            <div className="space-y-2">
              <Label>Unit</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger>
                  <SelectValue placeholder="Unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">kg</SelectItem>
                  <SelectItem value="L">L</SelectItem>
                  <SelectItem value="g">g</SelectItem>
                  <SelectItem value="ml">ml</SelectItem>
                  <SelectItem value="mg">mg</SelectItem>
                  <SelectItem value="units">units</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Low Stock Threshold</Label>
            <Input type="number" step="0.01" value={lowStockThreshold} onChange={e => setLowStockThreshold(e.target.value)} placeholder="50" />
            <p className="text-xs text-muted-foreground">Alert when available stock falls below this value</p>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description..." rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading || !name || !totalQuantity} className="bg-indigo-600 hover:bg-indigo-700">
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {solvent ? 'Update' : 'Add'} Solvent
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
