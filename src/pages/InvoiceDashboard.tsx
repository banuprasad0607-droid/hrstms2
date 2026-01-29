import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader, FloatingCard, EmptyState } from "@/components/enterprise";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Search, FileText, MoreHorizontal, Eye, Pencil, Trash2, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";
import { generateInvoicePDF, InvoiceData } from "@/utils/generateInvoicePDF";

interface Invoice {
    id: string;
    invoice_number: string;
    client_name: string;
    issue_date: string;
    due_date: string;
    total_amount: number;
    status: "Draft" | "Sent" | "Paid" | "Overdue" | "Cancelled";
    items: any[];
    subtotal: number;
    tax_rate: number;
    tax_amount: number;
    client_email?: string;
    client_address?: string;
    notes?: string;
}

const STATUS_COLORS = {
    Draft: "bg-slate-100 text-slate-700",
    Sent: "bg-blue-100 text-blue-700",
    Paid: "bg-green-100 text-green-700",
    Overdue: "bg-red-100 text-red-700",
    Cancelled: "bg-gray-100 text-gray-700",
};

export default function InvoiceDashboard() {
    const navigate = useNavigate();
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchInvoices = async () => {
        try {
            setLoading(true);
            const { data, error } = await (supabase as any)
                .from("invoices")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;
            setInvoices(data || []);
        } catch (error) {
            console.error("Error fetching invoices:", error);
            toast.error("Failed to load invoices");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInvoices();
    }, []);

    const handleDownloadPDF = (invoice: Invoice) => {
        try {
            const pdfData: InvoiceData = {
                invoice_number: invoice.invoice_number,
                client_name: invoice.client_name,
                client_email: invoice.client_email,
                client_address: invoice.client_address,
                issue_date: invoice.issue_date,
                due_date: invoice.due_date,
                items: invoice.items,
                subtotal: invoice.subtotal,
                tax_rate: invoice.tax_rate,
                tax_amount: invoice.tax_amount,
                total_amount: invoice.total_amount,
                notes: invoice.notes,
            };
            generateInvoicePDF(pdfData);
            toast.success("Invoice PDF downloaded");
        } catch (error) {
            console.error("PDF Error:", error);
            toast.error("Failed to generate PDF");
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this invoice?")) return;
        try {
            const { error } = await (supabase as any)
                .from("invoices")
                .delete()
                .eq("id", id);

            if (error) throw error;
            toast.success("Invoice deleted");
            setInvoices(invoices.filter(inv => inv.id !== id));
        } catch (error) {
            console.error("Delete error:", error);
            toast.error("Failed to delete invoice");
        }
    };

    const filteredInvoices = invoices.filter(inv =>
        inv.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.invoice_number.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Invoices"
                    description="Manage and generate client invoices"
                    actions={
                        <Button onClick={() => navigate("/invoices/create")} className="gap-2">
                            <Plus className="h-4 w-4" /> Create Invoice
                        </Button>
                    }
                />

                <div className="flex items-center gap-4 bg-background/50 p-1 rounded-lg w-full md:w-auto">
                    <div className="relative flex-1 md:w-80">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search invoices..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 bg-background"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                ) : filteredInvoices.length === 0 ? (
                    <EmptyState
                        icon={<FileText className="h-10 w-10" />}
                        title="No invoices found"
                        description={searchTerm ? "Try adjusting your search" : "Create your first invoice to get started"}
                        action={
                            !searchTerm && (
                                <Button onClick={() => navigate("/invoices/create")} variant="outline">
                                    Create Invoice
                                </Button>
                            )
                        }
                    />
                ) : (
                    <FloatingCard className="overflow-hidden p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Invoice #</TableHead>
                                    <TableHead>Client</TableHead>
                                    <TableHead>Issue Date</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredInvoices.map((invoice) => (
                                    <TableRow key={invoice.id}>
                                        <TableCell className="font-mono font-medium">
                                            {invoice.invoice_number}
                                        </TableCell>
                                        <TableCell>{invoice.client_name}</TableCell>
                                        <TableCell>{format(new Date(invoice.issue_date), "MMM dd, yyyy")}</TableCell>
                                        <TableCell>{format(new Date(invoice.due_date), "MMM dd, yyyy")}</TableCell>
                                        <TableCell className="font-semibold">
                                            ₹{invoice.total_amount.toLocaleString()}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary" className={STATUS_COLORS[invoice.status]}>
                                                {invoice.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => navigate(`/invoices/${invoice.id}`)}>
                                                        <Eye className="mr-2 h-4 w-4" /> View Details
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => navigate(`/invoices/edit/${invoice.id}`)}>
                                                        <Pencil className="mr-2 h-4 w-4" /> Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDownloadPDF(invoice)}>
                                                        <FileText className="mr-2 h-4 w-4" /> Download PDF
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        onClick={() => handleDelete(invoice.id)}
                                                        className="text-destructive focus:text-destructive"
                                                    >
                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </FloatingCard>
                )}
            </div>
        </DashboardLayout>
    );
}
