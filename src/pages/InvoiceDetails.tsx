import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Download, Send, FileText, Pencil, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";
import { generateInvoicePDF, InvoiceData } from "@/utils/generateInvoicePDF";

const STATUS_COLORS = {
    Draft: "bg-slate-100 text-slate-700",
    Sent: "bg-blue-100 text-blue-700",
    Paid: "bg-green-100 text-green-700",
    Overdue: "bg-red-100 text-red-700",
    Cancelled: "bg-gray-100 text-gray-700",
};

export default function InvoiceDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        const fetchInvoice = async () => {
            try {
                setLoading(true);
                const { data, error } = await (supabase as any)
                    .from("invoices")
                    .select("*")
                    .eq("id", id)
                    .single();

                if (error) throw error;
                setInvoice(data);
            } catch (error) {
                console.error("Error fetching invoice:", error);
                toast.error("Failed to load invoice details");
            } finally {
                setLoading(false);
            }
        };

        fetchInvoice();
    }, [id]);

    const handleDownloadPDF = () => {
        if (!invoice) return;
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

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            </DashboardLayout>
        );
    }

    if (!invoice) {
        return (
            <DashboardLayout>
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                    <FileText className="h-12 w-12 text-muted-foreground" />
                    <h2 className="text-xl font-semibold">Invoice not found</h2>
                    <Button onClick={() => navigate("/invoices")}>Back to Invoices</Button>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => navigate("/invoices")}>
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl font-bold tracking-tight">
                                    Invoice #{invoice.invoice_number}
                                </h1>
                                <Badge variant="secondary" className={STATUS_COLORS[invoice.status as keyof typeof STATUS_COLORS]}>
                                    {invoice.status}
                                </Badge>
                            </div>
                            <p className="text-muted-foreground">
                                Issued on {format(new Date(invoice.issue_date), "MMM dd, yyyy")}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={() => navigate(`/invoices/edit/${id}`)}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit
                        </Button>
                        <Button variant="outline" onClick={handleDownloadPDF}>
                            <Download className="mr-2 h-4 w-4" /> Download PDF
                        </Button>
                        <Button>
                            <Send className="mr-2 h-4 w-4" /> Send Invoice
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Invoice Items</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="border rounded-lg overflow-hidden">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-muted/50 text-muted-foreground font-medium">
                                            <tr>
                                                <th className="px-4 py-3">Description</th>
                                                <th className="px-4 py-3 text-center">Qty</th>
                                                <th className="px-4 py-3 text-right">Price</th>
                                                <th className="px-4 py-3 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {invoice.items.map((item: any, i: number) => (
                                                <tr key={i}>
                                                    <td className="px-4 py-3">{item.description}</td>
                                                    <td className="px-4 py-3 text-center">{item.quantity}</td>
                                                    <td className="px-4 py-3 text-right">₹{item.unit_price?.toFixed(2)}</td>
                                                    <td className="px-4 py-3 text-right font-medium">₹{item.total?.toFixed(2)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mt-6 flex justify-end">
                                    <div className="w-64 space-y-3">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Subtotal</span>
                                            <span>₹{invoice.subtotal?.toFixed(2)}</span>
                                        </div>
                                        {/* CGST/SGST Visuals */}
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">CGST ({(invoice.tax_rate / 2)}%)</span>
                                            <span>₹{(invoice.tax_amount / 2)?.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">SGST ({(invoice.tax_rate / 2)}%)</span>
                                            <span>₹{(invoice.tax_amount / 2)?.toFixed(2)}</span>
                                        </div>

                                        <Separator />
                                        <div className="flex justify-between font-bold text-lg">
                                            <span>Total</span>
                                            <span>₹{invoice.total_amount?.toFixed(2)}</span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {invoice.notes && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Notes & Terms</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{invoice.notes}</p>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Client Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <span className="text-xs text-muted-foreground block mb-1">Client Name</span>
                                    <p className="font-medium">{invoice.client_name}</p>
                                </div>
                                {invoice.client_email && (
                                    <div>
                                        <span className="text-xs text-muted-foreground block mb-1">Email</span>
                                        <p className="text-sm">{invoice.client_email}</p>
                                    </div>
                                )}
                                {invoice.client_address && (
                                    <div>
                                        <span className="text-xs text-muted-foreground block mb-1">Address</span>
                                        <p className="text-sm">{invoice.client_address}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Timeline</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <span className="text-xs text-muted-foreground block mb-1">Issue Date</span>
                                    <p className="font-medium">{format(new Date(invoice.issue_date), "MMM dd, yyyy")}</p>
                                </div>
                                <div>
                                    <span className="text-xs text-muted-foreground block mb-1">Due Date</span>
                                    <p className="text-destructive font-medium">{format(new Date(invoice.due_date), "MMM dd, yyyy")}</p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
