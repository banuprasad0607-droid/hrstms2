import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useProfiles } from "@/hooks/useProfiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Save, Calculator, Check, ChevronsUpDown, UserSearch } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// Zod Schema
const offerLetterSchema = z.object({
    // Section A: Candidate Details
    candidate_name: z.string().min(2, "Name is required"),
    email: z.string().email("Invalid email"),
    phone: z.string().min(10, "Phone number is required"),
    address: z.string().optional(),

    // Section B: Job Details
    designation: z.string().min(2, "Designation is required"),
    department: z.string().min(2, "Department is required"),
    reporting_manager: z.string().optional(),
    work_location: z.string().optional(),
    employment_type: z.string().default("Full-time"),

    // Section C: Salary Structure
    ctc_annual: z.coerce.number().min(1, "CTC is required"),
    basic: z.coerce.number().optional(),
    hra: z.coerce.number().optional(),
    allowances: z.coerce.number().optional(),
    pf: z.coerce.number().optional(),
    esi: z.coerce.number().optional(),
    bonus: z.coerce.number().optional(),
    other: z.coerce.number().optional(),

    // Section D: Joining Details
    joining_date: z.string().min(1, "Joining Date is required"),
    probation_period: z.string().optional(),
    working_hours: z.string().optional(),
    shift: z.string().optional(),

    // Section E: Terms
    notice_period: z.string().optional(),
    bond_enabled: z.boolean().default(false),
    bond_text: z.string().optional(),
    documents_required: z.array(z.string()).optional(),
    custom_terms: z.string().optional(),
});

type OfferLetterForm = z.infer<typeof offerLetterSchema>;

export default function CreateOfferLetter() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user } = useAuth();
    const { profiles: employees } = useProfiles();
    const [loading, setLoading] = useState(false);
    const [openCombobox, setOpenCombobox] = useState(false);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
    const isEditMode = !!id;

    const form = useForm<OfferLetterForm>({
        resolver: zodResolver(offerLetterSchema),
        defaultValues: {
            employment_type: "Full-time",
            documents_required: [],
            bond_enabled: false,
        },
    });

    const handleEmployeeSelect = (employeeId: string) => {
        const employee = employees.find(e => e.id === employeeId);
        if (employee) {
            setSelectedEmployeeId(employeeId);
            setOpenCombobox(false);

            // Auto-fill form fields
            form.setValue("candidate_name", employee.full_name || "");
            form.setValue("email", employee.email || "");
            form.setValue("phone", employee.phone || "");
            form.setValue("department", employee.department || "");
            // Note: designation/joining_date not available in basic profile

            toast.info(`Details autofilled for ${employee.full_name}`);
        }
    };

    // Fetch data if editing
    useEffect(() => {
        if (!id) return;

        const fetchOffer = async () => {
            try {
                setLoading(true);
                const { data, error } = await (supabase as any)
                    .from("offer_letters")
                    .select("*")
                    .eq("id", id)
                    .single();

                if (error) throw error;
                if (data) {
                    // Map DB data to Form inputs
                    form.reset({
                        candidate_name: data.candidate_name,
                        email: data.email,
                        phone: data.phone,
                        address: data.address || "",

                        designation: data.designation,
                        department: data.department,
                        reporting_manager: data.reporting_manager || "",
                        work_location: data.work_location || "",
                        employment_type: data.employment_type || "Full-time",

                        ctc_annual: data.salary_details?.ctc_annual || 0,
                        basic: data.salary_details?.basic,
                        hra: data.salary_details?.hra,
                        pf: data.salary_details?.pf,
                        esi: data.salary_details?.esi,
                        allowances: data.salary_details?.allowances,
                        bonus: data.salary_details?.bonus,
                        other: data.salary_details?.other,

                        joining_date: data.joining_date,
                        probation_period: data.terms_conditions?.probation_period || "",
                        working_hours: data.terms_conditions?.working_hours || "",
                        shift: data.terms_conditions?.shift || "",

                        notice_period: data.terms_conditions?.notice_period || "",
                        bond_enabled: data.terms_conditions?.bond_enabled || false,
                        bond_text: data.terms_conditions?.bond_text || "",
                        documents_required: data.terms_conditions?.documents_required || [],
                        custom_terms: data.terms_conditions?.custom_terms || "",
                    });
                }
            } catch (error) {
                console.error("Error fetching offer:", error);
                toast.error("Failed to load offer details");
            } finally {
                setLoading(false);
            }
        };

        fetchOffer();
    }, [id, form]);

    const { watch, setValue } = form;
    const ctcAnnual = watch("ctc_annual");

    // Auto-calculate salary breakup (Only if not editing or explicitly changed?)
    // Actually, we want it to run on CTC change regardless, so keeping it is fine.
    useEffect(() => {
        if (ctcAnnual && ctcAnnual > 0) {
            const monthlyCTC = ctcAnnual / 12;

            // Basic rule: 40% or 50% of CTC. Let's assume 50% for Basic
            const basic = Math.round(monthlyCTC * 0.5);

            // HRA: 40% of Basic (Non-Metro) or 50% (Metro). Let's use 40%
            const hra = Math.round(basic * 0.4);

            // PF: 12% of Basic (capped usually, but simplified here)
            const pf = Math.round(basic * 0.12);

            // ESI: 0.75% of Gross (simplified) - optional depending on salary
            const esi = 0; // standard logic can be complex, keeping 0 for now

            // Allowances = Remainder
            const allowances = Math.max(0, monthlyCTC - (basic + hra + pf + esi));

            setValue("basic", basic);
            setValue("hra", hra);
            setValue("pf", pf);
            setValue("esi", esi);
            setValue("allowances", allowances);
        }
    }, [ctcAnnual, setValue]);

    const onSubmit = async (data: OfferLetterForm) => {
        try {
            setLoading(true);

            const offerData = {
                candidate_name: data.candidate_name,
                email: data.email,
                phone: data.phone,
                address: data.address,

                designation: data.designation,
                department: data.department,
                reporting_manager: data.reporting_manager,
                work_location: data.work_location,
                employment_type: data.employment_type,

                joining_date: data.joining_date,
                status: "Draft",

                salary_details: {
                    ctc_annual: data.ctc_annual,
                    basic: data.basic,
                    hra: data.hra,
                    pf: data.pf,
                    esi: data.esi,
                    allowances: data.allowances,
                    bonus: data.bonus,
                    other: data.other,
                },

                terms_conditions: {
                    notice_period: data.notice_period,
                    bond_enabled: data.bond_enabled,
                    bond_text: data.bond_text,
                    documents_required: data.documents_required,
                    custom_terms: data.custom_terms,
                    probation_period: data.probation_period,
                    working_hours: data.working_hours,
                    shift: data.shift,
                },

                system_details: {
                    created_by_email: user?.email,
                },

                created_by: user?.id,
            };

            if (isEditMode) {
                const { error } = await (supabase as any)
                    .from("offer_letters")
                    .update(offerData)
                    .eq("id", id);
                if (error) throw error;
                toast.success("Offer Letter updated successfully!");
            } else {
                const { error } = await (supabase as any)
                    .from("offer_letters")
                    .insert(offerData);
                if (error) throw error;
                toast.success("Offer Letter created successfully!");
            }
            navigate("/offer-letters");
        } catch (error: any) {
            console.error("Error creating offer letter:", error);
            toast.error(error.message || "Failed to create offer letter");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-10">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{isEditMode ? "Edit Offer Letter" : "Create Offer Letter"}</h1>
                    <p className="text-muted-foreground">{isEditMode ? "Update offer details" : "Generate a new offer letter for a candidate"}</p>
                </div>
            </div>

            {/* Employee Selection Dropdown for Autofill */}
            {!isEditMode && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6">
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                <UserSearch className="h-4 w-4 text-indigo-500" />
                                Autofill from Existing Employee
                            </h3>
                            <p className="text-xs text-slate-500">Select an employee to populate details automatically.</p>
                        </div>
                        <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openCombobox}
                                    className="w-full sm:w-[300px] justify-between"
                                >
                                    {selectedEmployeeId
                                        ? employees.find((e) => e.id === selectedEmployeeId)?.full_name
                                        : "Select employee..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0">
                                <Command>
                                    <CommandInput placeholder="Search employee..." />
                                    <CommandList>
                                        <CommandEmpty>No employee found.</CommandEmpty>
                                        <CommandGroup>
                                            {employees.map((employee) => (
                                                <CommandItem
                                                    key={employee.id}
                                                    value={employee.full_name}
                                                    onSelect={() => handleEmployeeSelect(employee.id)}
                                                >
                                                    <Check
                                                        className={cn(
                                                            "mr-2 h-4 w-4",
                                                            selectedEmployeeId === employee.id ? "opacity-100" : "opacity-0"
                                                        )}
                                                    />
                                                    <div className="flex flex-col">
                                                        <span>{employee.full_name}</span>
                                                        <span className="text-xs text-muted-foreground">{employee.email}</span>
                                                    </div>
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>
                </div>
            )}

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {/* Section A: Candidate Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Candidate Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="candidate_name">Full Name *</Label>
                            <Input id="candidate_name" {...form.register("candidate_name")} placeholder="John Doe" />
                            {form.formState.errors.candidate_name && (
                                <p className="text-sm text-destructive">{form.formState.errors.candidate_name.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email *</Label>
                            <Input id="email" type="email" {...form.register("email")} placeholder="john@example.com" />
                            {form.formState.errors.email && (
                                <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Phone *</Label>
                            <Input id="phone" {...form.register("phone")} placeholder="+91 9876543210" />
                            {form.formState.errors.phone && (
                                <p className="text-sm text-destructive">{form.formState.errors.phone.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="address">Address</Label>
                            <Input id="address" {...form.register("address")} placeholder="Current Address" />
                        </div>
                    </CardContent>
                </Card>

                {/* Section B: Job Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Job Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="designation">Designation *</Label>
                            <Input id="designation" {...form.register("designation")} placeholder="Software Engineer" />
                            {form.formState.errors.designation && (
                                <p className="text-sm text-destructive">{form.formState.errors.designation.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="department">Department *</Label>
                            <Select onValueChange={(val) => setValue("department", val)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Department" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Engineering">Engineering</SelectItem>
                                    <SelectItem value="HR">HR</SelectItem>
                                    <SelectItem value="Sales">Sales</SelectItem>
                                    <SelectItem value="Operations">Operations</SelectItem>
                                    <SelectItem value="Finance">Finance</SelectItem>
                                </SelectContent>
                            </Select>
                            {form.formState.errors.department && (
                                <p className="text-sm text-destructive">{form.formState.errors.department.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="reporting_manager">Reporting Manager</Label>
                            <Input id="reporting_manager" {...form.register("reporting_manager")} placeholder="Manager Name" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="work_location">Work Location</Label>
                            <Input id="work_location" {...form.register("work_location")} placeholder="Head Office" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="employment_type">Employment Type</Label>
                            <Select
                                defaultValue="Full-time"
                                onValueChange={(val) => setValue("employment_type", val)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Full-time">Full-time</SelectItem>
                                    <SelectItem value="Contract">Contract</SelectItem>
                                    <SelectItem value="Intern">Intern</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {/* Section C: Salary Structure */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            Salary Structure
                            <Calculator className="h-4 w-4 text-muted-foreground" />
                        </CardTitle>
                        <CardDescription>Enter Annual CTC to auto-calculate monthly breakup</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="p-4 bg-muted/50 rounded-lg">
                            <div className="space-y-2">
                                <Label htmlFor="ctc_annual" className="text-lg font-semibold">Annual CTC (₹) *</Label>
                                <Input
                                    id="ctc_annual"
                                    type="number"
                                    {...form.register("ctc_annual")}
                                    className="text-lg h-12"
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="basic">Basic (Monthly)</Label>
                                <Input id="basic" type="number" {...form.register("basic")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="hra">HRA (Monthly)</Label>
                                <Input id="hra" type="number" {...form.register("hra")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="allowances">Allowances</Label>
                                <Input id="allowances" type="number" {...form.register("allowances")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="pf">PF (Employer)</Label>
                                <Input id="pf" type="number" {...form.register("pf")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="esi">ESI</Label>
                                <Input id="esi" type="number" {...form.register("esi")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="bonus">Bonus / Variable</Label>
                                <Input id="bonus" type="number" {...form.register("bonus")} />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Section D: Joining Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Joining Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="joining_date">Date of Joining *</Label>
                            <Input id="joining_date" type="date" {...form.register("joining_date")} />
                            {form.formState.errors.joining_date && (
                                <p className="text-sm text-destructive">{form.formState.errors.joining_date.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="probation_period">Probation Period</Label>
                            <Input id="probation_period" {...form.register("probation_period")} placeholder="e.g. 6 Months" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="working_hours">Working Hours</Label>
                            <Input id="working_hours" {...form.register("working_hours")} placeholder="e.g. 9:30 AM - 6:30 PM" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="shift">Shift</Label>
                            <Input id="shift" {...form.register("shift")} placeholder="General" />
                        </div>
                    </CardContent>
                </Card>

                {/* Section E: Terms & Conditions */}
                <Card>
                    <CardHeader>
                        <CardTitle>Terms & Conditions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="notice_period">Notice Period</Label>
                                <Input id="notice_period" {...form.register("notice_period")} placeholder="e.g. 90 Days" />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="bond_enabled"
                                    checked={watch("bond_enabled")}
                                    onCheckedChange={(checked) => setValue("bond_enabled", checked as boolean)}
                                />
                                <Label htmlFor="bond_enabled">Include Bond / Service Agreement</Label>
                            </div>

                            {watch("bond_enabled") && (
                                <div className="space-y-2 pl-6 border-l-2">
                                    <Label htmlFor="bond_text">Bond Details</Label>
                                    <Textarea
                                        id="bond_text"
                                        {...form.register("bond_text")}
                                        placeholder="Enter bond terms..."
                                    />
                                </div>
                            )}
                        </div>

                        <Separator />

                        <div className="space-y-2">
                            <Label>Documents Required on Joining</Label>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                {["Aadhaar Card", "PAN Card", "Bank Details", "Passport Size Photo", "Educational Certificates", "Previous Relieving Letter", "Payslips"].map((doc) => (
                                    <div key={doc} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`doc_${doc}`}
                                            onCheckedChange={(checked) => {
                                                const current = watch("documents_required") || [];
                                                if (checked) {
                                                    setValue("documents_required", [...current, doc]);
                                                } else {
                                                    setValue("documents_required", current.filter(d => d !== doc));
                                                }
                                            }}
                                        />
                                        <Label htmlFor={`doc_${doc}`} className="text-sm font-normal">{doc}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="custom_terms">Additional Terms</Label>
                            <Textarea
                                id="custom_terms"
                                {...form.register("custom_terms")}
                                placeholder="Any specific clauses..."
                                className="h-24"
                            />
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-4">
                    <Button type="button" variant="outline" onClick={() => navigate("/offer-letters")}>Cancel</Button>
                    <Button type="submit" disabled={loading}>
                        {loading ? "Saving..." : (
                            <>
                                <Save className="mr-2 h-4 w-4" /> {isEditMode ? "Update Offer Letter" : "Save Offer Letter"}
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    );
}
