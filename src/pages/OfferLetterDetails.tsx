import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";
import {
    ArrowLeft,
    Edit,
    Download,
    Send,
    UserPlus,
    Calendar,
    Building2,
    MapPin,
    Briefcase,
    IndianRupee,
    FileText,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import { generateOfferLetterPDF } from "@/utils/generateOfferLetterPDF";
import { SendOfferDialog } from "@/components/offer-letters/SendOfferDialog";

interface OfferLetter {
    id: string;
    candidate_name: string;
    email: string;
    phone: string;
    designation: string;
    department: string;
    reporting_manager?: string;
    work_location?: string;
    employment_type?: string;
    joining_date: string;
    status: "Draft" | "Sent" | "Accepted" | "Rejected" | "Expired";
    created_at: string;
    offer_letter_number?: string;
    address?: string;
    salary_details: {
        ctc_annual: number;
        basic: number;
        hra: number;
        pf: number;
        esi: number;
        allowances: number;
        bonus: number;
        other: number;
    };
    terms_conditions: {
        notice_period?: string;
        probation_period?: string;
        working_hours?: string;
        shift?: string;
        bond_enabled?: boolean;
        bond_text?: string;
        documents_required?: string[];
        custom_terms?: string;
    };
    system_details: {
        aadhaar?: string;
        pan?: string;
    };
}

export default function OfferLetterDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [offer, setOffer] = useState<OfferLetter | null>(null);
    const [isSendDialogOpen, setIsSendDialogOpen] = useState(false);

    useEffect(() => {
        if (!id) return;
        fetchOffer();
    }, [id]);

    const fetchOffer = async () => {
        try {
            setLoading(true);
            const { data, error } = await (supabase as any)
                .from("offer_letters")
                .select("*")
                .eq("id", id)
                .single();

            if (error) throw error;
            setOffer(data as any);
        } catch (error: any) {
            console.error("Error fetching offer:", error);
            toast.error("Failed to load details");
            navigate("/offer-letters");
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Draft": return "bg-slate-500/10 text-slate-700";
            case "Sent": return "bg-blue-500/10 text-blue-700";
            case "Accepted": return "bg-green-500/10 text-green-700";
            case "Rejected": return "bg-red-500/10 text-red-700";
            case "Expired": return "bg-orange-500/10 text-orange-700";
            default: return "bg-slate-500/10 text-slate-700";
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        );
    }

    if (!offer) return null;

    return (
        <div className="space-y-6 pb-10 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate("/offer-letters")}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight">{offer.candidate_name}</h1>
                            <Badge variant="secondary" className={getStatusColor(offer.status)}>
                                {offer.status}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground flex items-center gap-2 text-sm mt-1">
                            <Briefcase className="h-3.5 w-3.5" />
                            {offer.designation} • {offer.department}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => generateOfferLetterPDF(offer as any)}>
                        <Download className="mr-2 h-4 w-4" /> PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setIsSendDialogOpen(true)}>
                        <Send className="mr-2 h-4 w-4" /> Send
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/offer-letters/edit/${offer.id}`)}>
                        <Edit className="mr-2 h-4 w-4" /> Edit
                    </Button>
                    {offer.status === "Accepted" && (
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                            <UserPlus className="mr-2 h-4 w-4" /> Convert to Employee
                        </Button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Info */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Key Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Joining Date</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold flex items-center gap-2">
                                    {format(new Date(offer.joining_date), "MMM dd, yyyy")}
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Annual CTC</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">₹{offer.salary_details.ctc_annual.toLocaleString()}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">Monthly Gross</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    ₹{((offer.salary_details.basic || 0) + (offer.salary_details.hra || 0) + (offer.salary_details.allowances || 0)).toLocaleString()}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Salary Breakup */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Salary Breakup (Monthly)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div className="text-muted-foreground">Basic Salary</div>
                                    <div className="font-medium text-right">₹{offer.salary_details.basic?.toLocaleString()}</div>

                                    <div className="text-muted-foreground">HRA</div>
                                    <div className="font-medium text-right">₹{offer.salary_details.hra?.toLocaleString()}</div>

                                    <div className="text-muted-foreground">Allowances</div>
                                    <div className="font-medium text-right">₹{offer.salary_details.allowances?.toLocaleString()}</div>

                                    <div className="text-muted-foreground">PF (Employer)</div>
                                    <div className="font-medium text-right">₹{offer.salary_details.pf?.toLocaleString()}</div>

                                    <div className="text-muted-foreground">ESI</div>
                                    <div className="font-medium text-right">₹{offer.salary_details.esi?.toLocaleString()}</div>

                                    <div className="text-muted-foreground">Bonus/Variable</div>
                                    <div className="font-medium text-right">₹{offer.salary_details.bonus?.toLocaleString()}</div>
                                </div>
                                <Separator />
                                <div className="flex justify-between font-bold text-lg">
                                    <span>Total CTC (Annual)</span>
                                    <span>₹{offer.salary_details.ctc_annual.toLocaleString()}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Terms */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Terms & Conditions</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1">
                                <span className="text-sm text-muted-foreground">Probation Period</span>
                                <p className="font-medium">{offer.terms_conditions.probation_period || "N/A"}</p>
                            </div>
                            <div className="space-y-1">
                                <span className="text-sm text-muted-foreground">Notice Period</span>
                                <p className="font-medium">{offer.terms_conditions.notice_period || "N/A"}</p>
                            </div>
                            <div className="space-y-1">
                                <span className="text-sm text-muted-foreground">Working Hours</span>
                                <p className="font-medium">{offer.terms_conditions.working_hours || "Standard"}</p>
                            </div>
                            <div className="space-y-1">
                                <span className="text-sm text-muted-foreground">Shift</span>
                                <p className="font-medium">{offer.terms_conditions.shift || "General"}</p>
                            </div>
                            {offer.terms_conditions.bond_enabled && (
                                <div className="col-span-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
                                    <span className="text-sm font-semibold text-yellow-700 dark:text-yellow-500">Service Agreement / Bond</span>
                                    <p className="text-sm mt-1">{offer.terms_conditions.bond_text}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar Info */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Candidate Info</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                    {offer.candidate_name.charAt(0)}
                                </div>
                                <div>
                                    <p className="font-medium">{offer.candidate_name}</p>
                                    <p className="text-sm text-muted-foreground">{offer.email}</p>
                                </div>
                            </div>
                            <Separator />
                            <div className="space-y-3 text-sm">
                                <div>
                                    <span className="text-muted-foreground block text-xs">Phone</span>
                                    {offer.phone}
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-xs">Address</span>
                                    {offer.address || "N/A"}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Documents Required</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2">
                                {offer.terms_conditions.documents_required?.map((doc, i) => (
                                    <li key={i} className="flex items-center gap-2 text-sm">
                                        <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                                        {doc}
                                    </li>
                                ))}
                                {(!offer.terms_conditions.documents_required || offer.terms_conditions.documents_required.length === 0) && (
                                    <li className="text-sm text-muted-foreground">No specific documents listed</li>
                                )}
                            </ul>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <SendOfferDialog
                open={isSendDialogOpen}
                onOpenChange={setIsSendDialogOpen}
                offer={offer}
                onSent={fetchOffer}
            />
        </div>
    );
}

function CheckCircleIcon(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
    )
}
