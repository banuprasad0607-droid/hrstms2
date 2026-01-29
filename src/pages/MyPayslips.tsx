import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Eye, Download, Printer, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { useRef } from "react";
import { generatePayslipPDF } from "@/utils/pdfGenerator";

// Types
type Payslip = {
    id: string;
    month: string;
    year: number;
    net_amount: number;
    status: string;
    generated_at: string;
    salary_snapshot: any;
    profiles: {
        full_name: string;
        department: string;
        email: string;
        // Joining date etc if needed, usually in profiles
    };
};

export default function MyPayslips() {
    const { user } = useAuth();

    const { data: payslips, isLoading } = useQuery({
        queryKey: ["my_payslips", user?.id],
        enabled: !!user,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("payslips")
                .select("*, profiles(full_name, department, email)")
                .eq("employee_id", user!.id)
                .order("year", { ascending: false })
                .order("generated_at", { ascending: false }); // Sort by newest
            if (error) throw error;
            return data as unknown as Payslip[];
        },
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild title="Back to Dashboard">
                    <Link to="/dashboard">
                        <ArrowLeft className="h-6 w-6" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">My Payslips</h1>
                    <p className="text-muted-foreground">View and download your monthly payslips.</p>
                </div>
            </div>

            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Period</TableHead>
                                <TableHead>Date Generated</TableHead>
                                <TableHead>Net Pay</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payslips?.map((slip) => (
                                <TableRow key={slip.id}>
                                    <TableCell className="font-medium">{slip.month} {slip.year}</TableCell>
                                    <TableCell>{new Date(slip.generated_at).toLocaleDateString()}</TableCell>
                                    <TableCell>₹{slip.net_amount.toLocaleString()}</TableCell>
                                    <TableCell>
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${slip.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                            }`}>
                                            {slip.status}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right flex justify-end gap-2">
                                        <Button variant="outline" size="sm" onClick={() => generatePayslipPDF(slip as any)}>
                                            <Download className="h-4 w-4 mr-2" /> Download
                                        </Button>
                                        <PayslipViewer payslip={slip} />
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!payslips || payslips.length === 0) && !isLoading && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                        No payslips found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

function PayslipViewer({ payslip }: { payslip: Payslip }) {
    const componentRef = useRef<HTMLDivElement>(null);

    const handlePrint = () => {
        const content = componentRef.current;
        if (content) {
            const printWindow = window.open('', '', 'width=800,height=600');
            if (printWindow) {
                printWindow.document.write('<html><head><title>Payslip</title>');
                // Include some basic styles
                printWindow.document.write('<style>');
                printWindow.document.write(`
                    body { font-family: sans-serif; padding: 20px; }
                    .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
                    .company-name { font-size: 24px; font-weight: bold; }
                    .payslip-title { font-size: 18px; margin-top: 5px; }
                    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
                    .section-title { font-weight: bold; border-bottom: 1px solid #ccc; margin-bottom: 10px; padding-bottom: 5px; }
                    .row { display: flex; justify-content: space-between; margin-bottom: 5px; }
                    .total-row { font-weight: bold; border-top: 1px solid #333; padding-top: 5px; margin-top: 10px; }
                `);
                printWindow.document.write('</style>');
                printWindow.document.write('</head><body>');
                printWindow.document.write(content.innerHTML);
                printWindow.document.write('</body></html>');
                printWindow.document.close();
                printWindow.print();
            }
        }
    };

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" /> View
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <div className="flex justify-end mb-4">
                    <Button onClick={handlePrint} size="sm" variant="outline">
                        <Printer className="h-4 w-4 mr-2" /> Print / PDF
                    </Button>
                </div>

                {/* Printable Content */}
                <div ref={componentRef} className="p-8 border bg-white text-black rounded shadow-sm">
                    <div className="header text-center border-b-2 border-black pb-4 mb-6">
                        <div className="company-name text-2xl font-bold">RStockTracker Inc.</div>
                        <div className="payslip-title text-lg uppercase tracking-wider mt-2">Payslip for {payslip.month} {payslip.year}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 mb-6">
                        <div>
                            <div className="text-sm font-bold text-gray-500 uppercase mb-1">Employee Details</div>
                            <div className="font-bold">{payslip.profiles.full_name}</div>
                            <div className="text-sm">{payslip.profiles.department}</div>
                            <div className="text-sm">{payslip.profiles.email}</div>
                        </div>
                        <div className="text-right">
                            <div className="text-sm font-bold text-gray-500 uppercase mb-1">Pay Date</div>
                            <div>{new Date(payslip.generated_at).toLocaleDateString()}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                        <div>
                            <div className="section-title font-bold border-b border-gray-300 pb-2 mb-3">Earnings</div>
                            <div className="space-y-2">
                                <div className="row flex justify-between">
                                    <span>Basic Salary</span>
                                    <span>₹{payslip.salary_snapshot.basic?.toLocaleString() ?? 0}</span>
                                </div>
                                <div className="row flex justify-between">
                                    <span>HRA</span>
                                    <span>₹{payslip.salary_snapshot.hra?.toLocaleString() ?? 0}</span>
                                </div>
                                {payslip.salary_snapshot.allowances && Object.entries(payslip.salary_snapshot.allowances).map(([key, val]: [string, any]) => (
                                    <div key={key} className="row flex justify-between">
                                        <span>{key}</span>
                                        <span>₹{Number(val).toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div>
                            <div className="section-title font-bold border-b border-gray-300 pb-2 mb-3">Deductions</div>
                            <div className="space-y-2">
                                {payslip.salary_snapshot.deductions && Object.entries(payslip.salary_snapshot.deductions).map(([key, val]: [string, any]) => (
                                    <div key={key} className="row flex justify-between">
                                        <span>{key}</span>
                                        <span>₹{Number(val).toLocaleString()}</span>
                                    </div>
                                ))}
                                {(!payslip.salary_snapshot.deductions || Object.keys(payslip.salary_snapshot.deductions).length === 0) && (
                                    <div className="text-muted-foreground text-sm italic">No deductions</div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 pt-4 border-t-2 border-black flex justify-between items-center">
                        <div className="font-bold text-lg">Net Pay</div>
                        <div className="font-bold text-2xl">₹{payslip.net_amount.toLocaleString()}</div>
                    </div>

                    <div className="mt-12 text-center text-xs text-gray-500">
                        This is a computer-generated document and does not require a signature.
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
