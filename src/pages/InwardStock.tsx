import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSolvents } from "@/hooks/useSolvents";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Plus, PackagePlus, FileText, Calendar as CalendarIcon, Loader2, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";

interface InwardEntry {
    id: string;
    solvent_name: string;
    quantity: number;
    supplier_name: string;
    invoice_number: string;
    invoice_date: string;
    added_by_name: string;
    created_at: string;
    notes: string;
}

export default function InwardStock() {
    const { solvents, refreshSolvents } = useSolvents();
    const { profile } = useAuth();
    const navigate = useNavigate();

    // Form States
    const [isNewItem, setIsNewItem] = useState(false);
    const [selectedSolventId, setSelectedSolventId] = useState("");
    const [newSolventName, setNewSolventName] = useState("");
    const [newSolventCode, setNewSolventCode] = useState("");
    const [newSolventUnit, setNewSolventUnit] = useState("kg");

    const [quantity, setQuantity] = useState("");
    const [supplierName, setSupplierName] = useState("");
    const [invoiceNumber, setInvoiceNumber] = useState("");
    const [invoiceDate, setInvoiceDate] = useState(format(new Date(), "yyyy-MM-dd"));
    const [notes, setNotes] = useState("");

    // UI States
    const [loading, setLoading] = useState(false);
    const [fetchingHistory, setFetchingHistory] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [inwardHistory, setInwardHistory] = useState<InwardEntry[]>([]);

    useEffect(() => {
        fetchInwardHistory();
    }, []);

    const fetchInwardHistory = async () => {
        try {
            const { data, error } = await supabase
                .from('solvent_inwards')
                .select(`
                    *,
                    solvents (name),
                    profiles:added_by (full_name)
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const formattedData = data.map((item: any) => ({
                id: item.id,
                solvent_name: item.solvents?.name || 'Unknown',
                quantity: Number(item.quantity),
                supplier_name: item.supplier_name,
                invoice_number: item.invoice_number,
                invoice_date: item.invoice_date,
                added_by_name: item.profiles?.full_name || 'Unknown',
                created_at: item.created_at,
                notes: item.notes
            }));

            setInwardHistory(formattedData);
        } catch (error) {
            console.error("Error fetching inwards:", error);
        } finally {
            setFetchingHistory(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (isNewItem) {
                if (!newSolventName) throw new Error("Item Name is required");
                if (!newSolventCode) throw new Error("Item Code is required");
                if (!newSolventUnit) throw new Error("Unit is required");
            } else {
                if (!selectedSolventId) throw new Error("Please select a solvent");
            }

            if (!quantity || Number(quantity) <= 0) throw new Error("Please enter a valid quantity");
            if (!supplierName) throw new Error("Supplier Name is required");

            let targetSolventId = selectedSolventId;

            // 1. Create Solvent if it's new
            if (isNewItem) {
                const { data: newSolvent, error: createError } = await supabase
                    .from('solvents')
                    .insert({
                        name: newSolventName,
                        code: newSolventCode,
                        unit: newSolventUnit,
                        total_quantity: 0 // Will be updated by trigger or subsequent logic, but init as 0 is safer
                    })
                    .select()
                    .single();

                if (createError) throw createError;
                targetSolventId = newSolvent.id;
            }

            // 2. Add Inward Entry
            const { error } = await supabase.from('solvent_inwards').insert({
                solvent_id: targetSolventId,
                quantity: Number(quantity),
                supplier_name: supplierName,
                invoice_number: invoiceNumber || null,
                invoice_date: invoiceDate,
                notes: notes || null,
                added_by: profile?.id
            });

            if (error) throw error;

            toast.success(isNewItem ? "New Item Created & Stock Added" : "Stock Added Successfully");
            setDialogOpen(false);

            // Reset Form
            setIsNewItem(false);
            setSelectedSolventId("");
            setNewSolventName("");
            setNewSolventCode("");
            setNewSolventUnit("kg");
            setQuantity("");
            setSupplierName("");
            setInvoiceNumber("");
            setNotes("");

            // Refresh Data
            refreshSolvents();
            fetchInwardHistory();

        } catch (error: any) {
            console.error("Save error:", error);
            if (error.message?.includes('duplicate key')) {
                toast.error("Item with this code already exists!");
            } else if (error.message?.includes('relation "solvent_inwards" does not exist')) {
                toast.error("Database table missing! Please run the migration.");
            } else {
                toast.error(error.message || "Failed to save stock entry");
            }
        } finally {
            setLoading(false);
        }
    };

    const selectedSolventUnit = solvents.find(s => s.id === selectedSolventId)?.unit || "Qty";

    return (
        <DashboardLayout>
            <div className="max-w-6xl mx-auto space-y-6 p-6 pb-10">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Inward Stock</h1>
                        <p className="text-muted-foreground">Manage incoming stock and view history</p>
                    </div>
                    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2">
                                <PackagePlus className="h-4 w-4" />
                                Add Stock
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                            <DialogHeader>
                                <DialogTitle>Add Inward Details</DialogTitle>
                                <DialogDescription>
                                    Add stock for an existing item or register a new one.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex gap-4 mb-4 border-b">
                                <button
                                    type="button"
                                    className={`pb-2 text-sm font-medium transition-colors ${!isNewItem ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
                                    onClick={() => setIsNewItem(false)}
                                >
                                    Existing Item
                                </button>
                                <button
                                    type="button"
                                    className={`pb-2 text-sm font-medium transition-colors ${isNewItem ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
                                    onClick={() => setIsNewItem(true)}
                                >
                                    New Item
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                {isNewItem ? (
                                    <>
                                        <div className="space-y-2">
                                            <Label>Item Name *</Label>
                                            <Input
                                                placeholder="e.g. Methanol"
                                                value={newSolventName}
                                                onChange={(e) => setNewSolventName(e.target.value)}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label>Item Code *</Label>
                                                <Input
                                                    placeholder="e.g. METH-001"
                                                    value={newSolventCode}
                                                    onChange={(e) => setNewSolventCode(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Unit *</Label>
                                                <Select value={newSolventUnit} onValueChange={setNewSolventUnit}>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="kg">kg</SelectItem>
                                                        <SelectItem value="L">L</SelectItem>
                                                        <SelectItem value="g">g</SelectItem>
                                                        <SelectItem value="ml">ml</SelectItem>
                                                        <SelectItem value="units">units</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="space-y-2">
                                        <Label>Select Solvent *</Label>
                                        <Select value={selectedSolventId} onValueChange={setSelectedSolventId}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select Solvent" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {solvents.map((s) => (
                                                    <SelectItem key={s.id} value={s.id}>
                                                        {s.name} ({s.code}) - Cur: {s.total_quantity} {s.unit}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Quantity ({isNewItem ? (newSolventUnit || 'Units') : (selectedSolventUnit === 'Qty' ? 'Units' : selectedSolventUnit)}) *</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            placeholder="0.00"
                                            value={quantity}
                                            onChange={(e) => setQuantity(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Invoice Date *</Label>
                                        <Input
                                            type="date"
                                            value={invoiceDate}
                                            onChange={(e) => setInvoiceDate(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Supplier Name *</Label>
                                    <Input
                                        placeholder="Enter Supplier Name"
                                        value={supplierName}
                                        onChange={(e) => setSupplierName(e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Invoice Number</Label>
                                    <Input
                                        placeholder="INV-12345"
                                        value={invoiceNumber}
                                        onChange={(e) => setInvoiceNumber(e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Notes</Label>
                                    <Textarea
                                        placeholder="Any additional details..."
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                    />
                                </div>

                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                                    <Button type="submit" disabled={loading}>
                                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        {isNewItem ? "Create & Add Stock" : "Add Stock"}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Recent Inwards</CardTitle>
                        <CardDescription>History of all stock added to the inventory</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {fetchingHistory ? (
                            <div className="flex h-32 items-center justify-center">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : inwardHistory.length === 0 ? (
                            <div className="text-center py-10 text-muted-foreground">
                                No inward records found.
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Solvent</TableHead>
                                        <TableHead>Supplier</TableHead>
                                        <TableHead>Invoice</TableHead>
                                        <TableHead>Quantity</TableHead>
                                        <TableHead>Added By</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {inwardHistory.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>{format(new Date(item.created_at), "MMM dd, yyyy")}</TableCell>
                                            <TableCell className="font-medium">{item.solvent_name}</TableCell>
                                            <TableCell>{item.supplier_name}</TableCell>
                                            <TableCell>{item.invoice_number || "-"}</TableCell>
                                            <TableCell className="text-green-600 font-bold">+{item.quantity}</TableCell>
                                            <TableCell className="text-muted-foreground text-sm">{item.added_by_name}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
