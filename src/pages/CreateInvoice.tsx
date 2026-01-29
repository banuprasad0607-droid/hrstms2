import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, Calculator, Check, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const invoiceSchema = z.object({
    invoice_number: z.string().min(1, "Invoice number is required"),

    // Client Details
    client_name: z.string().min(1, "Client name is required"),
    client_email: z.string().email().optional().or(z.literal("")),
    client_address: z.string().optional(),
    client_gstin: z.string().optional(),

    issue_date: z.string().min(1, "Issue date is required"),
    due_date: z.string().min(1, "Due date is required"),
    status: z.enum(["Draft", "Sent", "Paid", "Overdue", "Cancelled"]),

    items: z.array(z.object({
        description: z.string().min(1, "Description required"),
        quantity: z.coerce.number().min(1, "Qty must be >= 1"),
        unit_price: z.coerce.number().min(0, "Price must be >= 0"),
        total: z.coerce.number() // Auto-calculated
    })).min(1, "At least one item required"),

    subtotal: z.coerce.number(),
    tax_rate: z.coerce.number().min(0).default(0),
    tax_amount: z.coerce.number(),
    total_amount: z.coerce.number(),

    notes: z.string().optional()
});

type InvoiceForm = z.infer<typeof invoiceSchema>;

interface Client {
    id: string;
    name: string;
    email?: string;
    address?: string;
    gstin?: string;
}

export default function CreateInvoice() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [clients, setClients] = useState<Client[]>([]);
    const [openClientCombobox, setOpenClientCombobox] = useState(false);
    const isEditMode = !!id;

    // Add Client State
    const [isAddClientOpen, setIsAddClientOpen] = useState(false);
    const [newClientName, setNewClientName] = useState("");
    const [newClientEmail, setNewClientEmail] = useState("");
    const [newClientAddress, setNewClientAddress] = useState("");
    const [newClientGstin, setNewClientGstin] = useState("");

    const handleCreateClient = async () => {
        if (!newClientName) return;
        setLoading(true);
        try {
            const { data, error } = await supabase.from('clients').insert({
                name: newClientName,
                email: newClientEmail,
                address: newClientAddress,
                gstin: newClientGstin
            }).select().single();

            if (error) throw error;

            setClients([...clients, data]);
            form.setValue("client_name", data.name);
            form.setValue("client_email", data.email || "");
            form.setValue("client_address", data.address || "");
            form.setValue("client_gstin", data.gstin || "");
            setOpenClientCombobox(false);
            setIsAddClientOpen(false);

            // Reset fields
            setNewClientName("");
            setNewClientEmail("");
            setNewClientAddress("");
            setNewClientGstin("");

            toast.success("Client created and selected");
        } catch (error: any) {
            toast.error("Error creating client: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    const form = useForm<InvoiceForm>({
        resolver: zodResolver(invoiceSchema),
        defaultValues: {
            invoice_number: `INV-${Date.now().toString().slice(-6)}`,
            status: "Draft",
            issue_date: new Date().toISOString().split('T')[0],
            due_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            items: [{ description: "", quantity: 1, unit_price: 0, total: 0 }],
            subtotal: 0,
            tax_rate: 0,
            tax_amount: 0,
            total_amount: 0,
            client_gstin: ""
        }
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items"
    });

    // Fetch Clients on Mount
    useEffect(() => {
        const fetchClients = async () => {
            const { data } = await (supabase as any).from('clients').select('*').order('name');
            if (data) setClients(data);
        };
        fetchClients();
    }, []);

    // Load Invoice if Edit Mode
    useEffect(() => {
        if (!id) return;
        const fetchInvoice = async () => {
            setLoading(true);
            const { data, error } = await (supabase as any)
                .from("invoices")
                .select("*")
                .eq("id", id)
                .single();
            setLoading(false);
            if (error) {
                toast.error("Failed to load invoice");
                return;
            }
            if (data) {
                form.reset({
                    ...data,
                });
            }
        };
        fetchInvoice();
    }, [id]);

    // Live Calculations
    const items = form.watch("items");
    const taxRate = form.watch("tax_rate");

    useEffect(() => {
        let sub = 0;
        items.forEach(item => {
            sub += (item.quantity || 0) * (item.unit_price || 0);
        });

        const taxAmt = (sub * (taxRate || 0)) / 100;
        const total = sub + taxAmt;

        form.setValue("subtotal", sub);
        form.setValue("tax_amount", taxAmt);
        form.setValue("total_amount", total);
    }, [JSON.stringify(items.map(i => ({ q: i.quantity, p: i.unit_price }))), taxRate]);

    const handleClientSelect = (clientName: string) => {
        const existingClient = clients.find(c => c.name.toLowerCase() === clientName.toLowerCase());

        form.setValue("client_name", clientName);

        if (existingClient) {
            if (existingClient.email) form.setValue("client_email", existingClient.email);
            if (existingClient.address) form.setValue("client_address", existingClient.address);
            if (existingClient.gstin) form.setValue("client_gstin", existingClient.gstin);
            toast.info(`Loaded details for ${existingClient.name}`);
        }

        setOpenClientCombobox(false);
    };

    const saveClient = async (data: InvoiceForm) => {
        // Check if client exists, if not create/update
        const clientData = {
            name: data.client_name,
            email: data.client_email || null,
            address: data.client_address || null,
            gstin: data.client_gstin || null,
            updated_at: new Date().toISOString()
        };

        const existing = clients.find(c => c.name.toLowerCase() === data.client_name.toLowerCase());

        try {
            if (existing) {
                // Optional: Update existing client with new details if changed?
                // Let's just update to keep latest info
                await (supabase as any).from('clients').update(clientData).eq('id', existing.id);
            } else {
                await (supabase as any).from('clients').insert([clientData]);
            }
        } catch (e) {
            console.error("Error saving client:", e);
        }
    };

    const onSubmit = async (data: InvoiceForm) => {
        try {
            setLoading(true);

            // 1. Save/Update Client
            await saveClient(data);

            // 2. Prepare Invoice Data
            const calculatedItems = data.items.map(item => ({
                ...item,
                total: item.quantity * item.unit_price
            }));
            const subtotal = calculatedItems.reduce((acc, curr) => acc + curr.total, 0);
            const taxAmount = (subtotal * data.tax_rate) / 100;
            const totalAmount = subtotal + taxAmount;

            const payload = {
                ...data,
                items: calculatedItems,
                subtotal,
                tax_amount: taxAmount,
                total_amount: totalAmount,
                updated_at: new Date().toISOString()
            };

            if (!isEditMode) {
                (payload as any).created_by = user?.id;
            }

            // 3. Save Invoice
            if (isEditMode) {
                const { error } = await (supabase as any)
                    .from("invoices")
                    .update(payload)
                    .eq("id", id);
                if (error) throw error;
                toast.success("Invoice updated");
            } else {
                const { error } = await (supabase as any)
                    .from("invoices")
                    .insert(payload);
                if (error) throw error;
                toast.success("Invoice created");
            }
            navigate("/invoices");

        } catch (error: any) {
            console.error("Save error:", error);
            if (error.message?.includes('relation "public.invoices" does not exist')) {
                toast.error("Database table missing! Please check migrations.");
            } else {
                toast.error(`Failed to save invoice: ${error.message}`);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-10 p-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{isEditMode ? "Edit Invoice" : "Create Invoice"}</h1>
                    <p className="text-muted-foreground">Manage invoice details and client information</p>
                </div>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Client Details</CardTitle>
                        <CardDescription>Search for an existing client or create a new one. New clients are saved automatically.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col space-y-2">
                            <Label>Client Search</Label>
                            <div className="flex gap-2">
                                <Popover open={openClientCombobox} onOpenChange={setOpenClientCombobox}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={openClientCombobox}
                                            className="w-full justify-between"
                                        >
                                            {form.watch("client_name")
                                                ? clients.find((client) => client.name === form.watch("client_name"))?.name || form.watch("client_name")
                                                : "Select client..."}
                                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[400px] p-0">
                                        <Command>
                                            <CommandInput placeholder="Search client..." />
                                            <CommandList>
                                                <CommandEmpty>No client found.</CommandEmpty>
                                                <CommandGroup>
                                                    {clients.map((client) => (
                                                        <CommandItem
                                                            key={client.id}
                                                            value={client.name}
                                                            onSelect={() => {
                                                                form.setValue("client_name", client.name);
                                                                form.setValue("client_email", client.email || "");
                                                                form.setValue("client_address", client.address || "");
                                                                form.setValue("client_gstin", client.gstin || "");
                                                                setOpenClientCombobox(false);
                                                                toast.success("Client details loaded");
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    form.watch("client_name") === client.name ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            {client.name}
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                                <Separator />
                                                <CommandGroup>
                                                    <CommandItem onSelect={() => {
                                                        setOpenClientCombobox(false);
                                                        setIsAddClientOpen(true);
                                                    }}>
                                                        <Plus className="mr-2 h-4 w-4" />
                                                        Create New Client
                                                    </CommandItem>
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                                <Button type="button" variant="outline" size="icon" onClick={() => setIsAddClientOpen(true)} title="Create New Client">
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Client Name</Label>
                                <Input {...form.register("client_name")} placeholder="Business Name" />
                            </div>
                            <div className="space-y-2">
                                <Label>GSTIN</Label>
                                <Input {...form.register("client_gstin")} placeholder="GSTIN Number" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Email</Label>
                            <Input {...form.register("client_email")} placeholder="client@example.com" />
                        </div>

                        <div className="space-y-2">
                            <Label>Billing Address</Label>
                            <Textarea {...form.register("client_address")} placeholder="Full Address" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Invoice Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Invoice Number *</Label>
                            <Input {...form.register("invoice_number")} />
                            {form.formState.errors.invoice_number && <p className="text-destructive text-sm">{form.formState.errors.invoice_number.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>Issue Date *</Label>
                            <Input type="date" {...form.register("issue_date")} />
                        </div>
                        <div className="space-y-2">
                            <Label>Due Date *</Label>
                            <Input type="date" {...form.register("due_date")} />
                        </div>
                        <div className="space-y-2">
                            <Label>Status</Label>
                            <Select onValueChange={(v) => form.setValue("status", v as any)} defaultValue={form.getValues("status")}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Draft">Draft</SelectItem>
                                    <SelectItem value="Sent">Sent</SelectItem>
                                    <SelectItem value="Paid">Paid</SelectItem>
                                    <SelectItem value="Overdue">Overdue</SelectItem>
                                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Items</CardTitle>
                        <CardDescription>Add line items to the invoice</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {fields.map((field, index) => (
                            <div key={field.id} className="grid grid-cols-12 gap-2 items-end border-b pb-4">
                                <div className="col-span-12 md:col-span-5 space-y-1">
                                    <Label className="text-xs">Description</Label>
                                    <Input {...form.register(`items.${index}.description` as const)} placeholder="Service or Product" />
                                </div>
                                <div className="col-span-4 md:col-span-2 space-y-1">
                                    <Label className="text-xs">Qty</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        {...form.register(`items.${index}.quantity` as const)}
                                    />
                                </div>
                                <div className="col-span-4 md:col-span-2 space-y-1">
                                    <Label className="text-xs">Price</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        {...form.register(`items.${index}.unit_price` as const)}
                                    />
                                </div>
                                <div className="col-span-3 md:col-span-2 space-y-1">
                                    <Label className="text-xs">Total</Label>
                                    <div className="h-10 px-3 py-2 bg-muted rounded-md text-sm flex items-center">
                                        ₹{((form.watch(`items.${index}.quantity`) || 0) * (form.watch(`items.${index}.unit_price`) || 0)).toFixed(2)}
                                    </div>
                                </div>
                                <div className="col-span-1 flex justify-end">
                                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="text-destructive">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                        <Button type="button" variant="outline" size="sm" onClick={() => append({ description: "", quantity: 1, unit_price: 0, total: 0 })}>
                            <Plus className="h-4 w-4 mr-2" /> Add Item
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Totals</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <Label>Notes / Payment Terms</Label>
                            <Textarea {...form.register("notes")} className="h-32" placeholder="Bank details, terms, etc." />
                        </div>
                        <div className="space-y-4 bg-muted/30 p-4 rounded-lg">
                            <div className="flex justify-between items-center text-sm">
                                <span>Subtotal</span>
                                <span>₹{form.watch("subtotal").toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <div className="flex items-center gap-2">
                                    <span>Tax Rate (%)</span>
                                    <Input
                                        type="number"
                                        className="w-20 h-8 text-right"
                                        min="0"
                                        {...form.register("tax_rate")}
                                    />
                                </div>
                                <span>₹{form.watch("tax_amount").toFixed(2)}</span>
                            </div>

                            {/* Tax Split Preview */}
                            {(form.watch("tax_rate") || 0) > 0 && (
                                <div className="text-xs text-muted-foreground space-y-1 pl-4 border-l-2">
                                    <div className="flex justify-between">
                                        <span>CGST ({(form.watch("tax_rate") / 2).toFixed(1)}%)</span>
                                        <span>₹{(form.watch("tax_amount") / 2).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>SGST ({(form.watch("tax_rate") / 2).toFixed(1)}%)</span>
                                        <span>₹{(form.watch("tax_amount") / 2).toFixed(2)}</span>
                                    </div>
                                </div>
                            )}

                            <Separator />
                            <div className="flex justify-between items-center font-bold text-lg">
                                <span>Total</span>
                                <span>₹{form.watch("total_amount").toFixed(2)}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-4">
                    <Button type="button" variant="outline" onClick={() => navigate("/invoices")}>Cancel</Button>
                    <Button type="submit" disabled={loading}>
                        {loading && <Calculator className="mr-2 h-4 w-4 animate-spin" />}
                        {isEditMode ? "Update Invoice" : "Create Invoice"}
                    </Button>
                </div>
            </form>

            {/* Add Client Dialog */}
            <Dialog open={isAddClientOpen} onOpenChange={setIsAddClientOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add New Client</DialogTitle>
                        <DialogDescription>
                            Create a new client profile to use in invoices.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label>Client Name *</Label>
                            <Input value={newClientName} onChange={e => setNewClientName(e.target.value)} placeholder="Acme Corp" />
                        </div>
                        <div className="space-y-2">
                            <Label>Email</Label>
                            <Input value={newClientEmail} onChange={e => setNewClientEmail(e.target.value)} placeholder="contact@acme.com" />
                        </div>
                        <div className="space-y-2">
                            <Label>GSTIN</Label>
                            <Input value={newClientGstin} onChange={e => setNewClientGstin(e.target.value)} placeholder="29ABCDE1234F1Z5" />
                        </div>
                        <div className="space-y-2">
                            <Label>Billing Address</Label>
                            <Textarea value={newClientAddress} onChange={e => setNewClientAddress(e.target.value)} placeholder="123 Business Park..." />
                        </div>
                        <Button onClick={handleCreateClient} disabled={loading || !newClientName} className="w-full">
                            {loading && <Calculator className="mr-2 h-4 w-4 animate-spin" />}
                            Create Client
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
