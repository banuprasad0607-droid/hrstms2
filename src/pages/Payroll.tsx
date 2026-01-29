import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Loader2, Plus, FileText, Download, Send, Database, ArrowLeft } from "lucide-react";
import { generatePayslipPDF } from "@/utils/pdfGenerator";

// Types
type EmployeeSalary = {
    id: string;
    user_id: string;
    ctc: number;
    basic: number;
    hra: number;
    allowances: Record<string, number>;
    deductions: Record<string, number>;
    net_salary: number;
    profiles: {
        full_name: string;
        email: string;
        department: string;
    };
};

type Payslip = {
    id: string;
    month: string;
    year: number;
    net_amount: number;
    status: string;
    generated_at: string;
    profiles: {
        full_name: string;
    };
};

export default function Payroll() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), "MMMM"));
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSeeding, setIsSeeding] = useState(false);

    // Fetch Salaries
    const { data: salaries, isLoading: isLoadingSalaries, error: salariesError } = useQuery({
        queryKey: ["employee_salaries"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("employee_salaries")
                .select("*, profiles(full_name, email, department)");
            if (error) {
                console.error("Error fetching salaries:", error);
                throw error;
            }
            return data as unknown as EmployeeSalary[];
        },
        retry: 1,
    });

    // Fetch Payslips
    const { data: payslips, isLoading: isLoadingPayslips } = useQuery({
        queryKey: ["payslips", selectedMonth, selectedYear],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("payslips")
                .select("*, profiles(full_name)")
                .eq("month", selectedMonth)
                .eq("year", selectedYear);
            if (error) throw error;
            return data as unknown as Payslip[];
        },
    });

    // Seeding Function
    const initializeData = async () => {
        setIsSeeding(true);
        try {
            // 1. Fetch all profiles
            const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id');
            if (profilesError) throw profilesError;

            // 2. Fetch existing salaries
            const { data: existingSalaries, error: salaryError } = await supabase.from('employee_salaries').select('user_id');
            if (salaryError) throw salaryError;

            const existingUserIds = new Set(existingSalaries?.map(s => s.user_id));

            // 3. Filter profiles needing salaries
            const salaryPayloads = profiles
                ?.filter(p => !existingUserIds.has(p.id))
                .map(p => ({
                    user_id: p.id,
                    ctc: 1200000,
                    basic: 50000,
                    hra: 20000,
                    allowances: { Transport: 5000, Medical: 5000 },
                    deductions: { PF: 3600, Tax: 1400 },
                    net_salary: 75000
                }));

            if (salaryPayloads && salaryPayloads.length > 0) {
                const { error: insertError } = await supabase.from('employee_salaries').insert(salaryPayloads);
                if (insertError) throw insertError;
                toast({ title: "Success", description: `Initialized salaries for ${salaryPayloads.length} employees.` });
            } else {
                toast({ title: "Info", description: "All employees already have salary structures." });
            }

            queryClient.invalidateQueries({ queryKey: ["employee_salaries"] });

        } catch (error: any) {
            toast({ variant: "destructive", title: "Error Seeding Data", description: error.message });
        } finally {
            setIsSeeding(false);
        }
    }

    // Generate Payslips Mutation
    const generatePayslips = async () => {
        setIsGenerating(true);
        try {
            console.log("Salaries data:", salaries);
            if (!salaries || salaries.length === 0) {
                console.error("No salaries found to generate payslips from.");
                throw new Error("No employee salaries defined. Please initialize data first.");
            }

            const payslipsToInsert = salaries.map((salary) => ({
                employee_id: salary.user_id,
                month: selectedMonth,
                year: selectedYear,
                salary_snapshot: {
                    ctc: salary.ctc,
                    basic: salary.basic,
                    hra: salary.hra,
                    allowances: salary.allowances,
                    deductions: salary.deductions,
                },
                net_amount: salary.net_salary,
                status: "Pending",
            }));

            console.log("Inserting payslips:", payslipsToInsert);
            const { error } = await supabase.from("payslips").insert(payslipsToInsert); // Note: Should handle upsert or check duplicates

            if (error) {
                if (error.code === '23505') { // Unique violation
                    throw new Error("Payslips for this month already exist.");
                }
                throw error;
            }

            toast({
                title: "Success",
                description: `Generated ${payslipsToInsert.length} payslips for ${selectedMonth} ${selectedYear}`,
            });
            queryClient.invalidateQueries({ queryKey: ["payslips"] });
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Error",
                description: error.message,
            });
        } finally {
            setIsGenerating(false);
        }
    };

    // Edit Salary State
    const [editingSalary, setEditingSalary] = useState<EmployeeSalary | null>(null);
    const [isEditOpen, setIsEditOpen] = useState(false);

    const handleEditClick = (salary: EmployeeSalary) => {
        setEditingSalary(salary);
        setIsEditOpen(true);
    };

    const handleSaveSalary = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingSalary) return;

        try {
            const { error } = await supabase
                .from('employee_salaries')
                .update({
                    ctc: editingSalary.ctc,
                    basic: editingSalary.basic,
                    hra: editingSalary.hra,
                    allowances: editingSalary.allowances,
                    deductions: editingSalary.deductions,
                    net_salary: editingSalary.net_salary
                })
                .eq('id', editingSalary.id);

            if (error) throw error;

            toast({ title: "Success", description: "Salary details updated." });
            setIsEditOpen(false);
            setEditingSalary(null);
            queryClient.invalidateQueries({ queryKey: ["employee_salaries"] });
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        }
    };

    const generateSinglePayslip = async (salary: EmployeeSalary) => {
        try {
            const payslip = {
                employee_id: salary.user_id,
                month: selectedMonth,
                year: selectedYear,
                salary_snapshot: {
                    ctc: salary.ctc,
                    basic: salary.basic,
                    hra: salary.hra,
                    allowances: salary.allowances,
                    deductions: salary.deductions,
                },
                net_amount: salary.net_salary,
                status: "Pending",
            };

            const { error } = await supabase.from("payslips").insert(payslip);

            if (error) {
                if (error.code === '23505') {
                    toast({ title: "Exists", description: `Payslip for ${salary.profiles.full_name} (${selectedMonth}) already exists.` });
                    return;
                }
                throw error;
            }

            toast({ title: "Generated", description: `Payslip for ${salary.profiles.full_name} created.` });
            queryClient.invalidateQueries({ queryKey: ["payslips"] });
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error.message });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} title="Back to Dashboard">
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Payroll Management</h1>
                        <p className="text-muted-foreground">Manage employee salaries and generate payslips.</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {(!salaries || salaries.length === 0) && (
                        <Button variant="outline" onClick={initializeData} disabled={isSeeding}>
                            {isSeeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Database className="mr-2 h-4 w-4" />}
                            Initialize Default Data
                        </Button>
                    )}
                    {/* Month/Year Selectors could go here */}
                    <div className="flex items-center gap-2 border rounded-md px-3 py-1 bg-white">
                        <span className="text-sm font-medium">{selectedMonth} {selectedYear}</span>
                    </div>
                    <Button onClick={generatePayslips} disabled={isGenerating}>
                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                        Generate All
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Salary Structure List */}
                <Card>
                    <CardHeader>
                        <CardTitle>Employee Salaries</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {isLoadingSalaries ? (
                            <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div>
                        ) : salariesError ? (
                            <div className="p-4 text-center text-red-500 bg-red-50 rounded-md">
                                <p className="font-semibold">Failed to load salary data.</p>
                                <p className="text-sm mt-1">{(salariesError as any).message}</p>
                                <p className="text-xs mt-2 text-muted-foreground">Did you run the migration script in Supabase?</p>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Employee</TableHead>
                                        <TableHead>Net Salary</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {salaries?.map((salary) => (
                                        <TableRow key={salary.id}>
                                            <TableCell>
                                                <div className="font-medium">{salary.profiles.full_name}</div>
                                                <div className="text-xs text-muted-foreground">{salary.profiles.department}</div>
                                            </TableCell>
                                            <TableCell>₹{salary.net_salary.toLocaleString()}</TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button variant="outline" size="sm" onClick={() => handleEditClick(salary)}>
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        title="Generate Single Payslip"
                                                        onClick={() => generateSinglePayslip(salary)}
                                                    >
                                                        <FileText className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {(!salaries || salaries.length === 0) && (
                                        <TableRow>
                                            <TableCell colSpan={3} className="text-center text-muted-foreground">
                                                No salaries defined yet.
                                                <Button variant="link" className="px-2" onClick={initializeData}>Initialize defaults</Button>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                {/* Generated Payslips */}
                <Card>
                    <CardHeader>
                        <CardTitle>Payslips ({selectedMonth} {selectedYear})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {isLoadingPayslips ? (
                            <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Employee</TableHead>
                                        <TableHead>Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {payslips?.map((slip) => (
                                        <TableRow key={slip.id}>
                                            <TableCell>{slip.profiles.full_name}</TableCell>
                                            <TableCell>₹{slip.net_amount.toLocaleString()}</TableCell>
                                            <TableCell>
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${slip.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {slip.status}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" onClick={() => generatePayslipPDF(slip as any)} title="Download PDF">
                                                    <Download className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {(!payslips || payslips.length === 0) && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center text-muted-foreground">No payslips generated for this period.</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Edit Salary Dialog */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Salary Details - {editingSalary?.profiles.full_name}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSaveSalary} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Net Salary (Monthly)</Label>
                                <Input
                                    type="number"
                                    value={editingSalary?.net_salary || 0}
                                    onChange={(e) => {
                                        const net = Number(e.target.value);
                                        const gross = net / 0.75;
                                        setEditingSalary(prev => prev ? ({
                                            ...prev,
                                            net_salary: net,
                                            ctc: Math.round(gross * 12),
                                            basic: Math.round(gross * 0.5),
                                            hra: Math.round(gross * 0.2)
                                        }) : null);
                                    }}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>CTC (Annual)</Label>
                                <Input
                                    type="number"
                                    value={editingSalary?.ctc || 0}
                                    onChange={(e) => {
                                        const ctc = Number(e.target.value);
                                        const gross = ctc / 12;
                                        setEditingSalary(prev => prev ? ({
                                            ...prev,
                                            ctc: ctc,
                                            net_salary: Math.round(gross * 0.75),
                                            basic: Math.round(gross * 0.5),
                                            hra: Math.round(gross * 0.2)
                                        }) : null);
                                    }}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Basic (Monthly)</Label>
                                <Input
                                    type="number"
                                    value={editingSalary?.basic || 0}
                                    onChange={(e) => setEditingSalary(prev => prev ? ({ ...prev, basic: Number(e.target.value) }) : null)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>HRA (Monthly)</Label>
                                <Input
                                    type="number"
                                    value={editingSalary?.hra || 0}
                                    onChange={(e) => setEditingSalary(prev => prev ? ({ ...prev, hra: Number(e.target.value) }) : null)}
                                />
                            </div>
                        </div>
                        <Button type="submit" className="w-full">Save Changes</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
