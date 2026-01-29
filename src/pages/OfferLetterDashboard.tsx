import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";
import {
    Plus,
    Search,
    MoreVertical,
    Eye,
    Edit,
    Download,
    Send,
    UserPlus,
    CheckCircle2,
    Clock,
    XCircle,
    FileText,
    Filter,
} from "lucide-react";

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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DashboardLayout } from '@/components/DashboardLayout';

import { generateOfferLetterPDF } from "@/utils/generateOfferLetterPDF";
import { SendOfferDialog } from "@/components/offer-letters/SendOfferDialog";

interface OfferLetter {
    id: string;
    candidate_name: string;
    email: string;
    phone: string;
    designation: string;
    department: string;
    joining_date: string;
    status: "Draft" | "Sent" | "Accepted" | "Rejected" | "Expired";
    created_at: string;
    salary_details: {
        ctc_annual?: number;
    };
}

export default function OfferLetterDashboard() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [offers, setOffers] = useState<OfferLetter[]>([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    // Send Offer Dialog State
    const [selectedOffer, setSelectedOffer] = useState<OfferLetter | null>(null);
    const [isSendDialogOpen, setIsSendDialogOpen] = useState(false);

    useEffect(() => {
        fetchOffers();
    }, []);

    const fetchOffers = async () => {
        try {
            setLoading(true);
            const { data, error } = await (supabase as any)
                .from("offer_letters")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;
            setOffers((data as any) || []);
        } catch (error: any) {
            console.error("Error fetching offer letters:", error);
            toast.error("Failed to load offer letters");
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Draft":
                return "bg-slate-500/10 text-slate-700 hover:bg-slate-500/20";
            case "Sent":
                return "bg-blue-500/10 text-blue-700 hover:bg-blue-500/20";
            case "Accepted":
                return "bg-green-500/10 text-green-700 hover:bg-green-500/20";
            case "Rejected":
                return "bg-red-500/10 text-red-700 hover:bg-red-500/20";
            case "Expired":
                return "bg-orange-500/10 text-orange-700 hover:bg-orange-500/20";
            default:
                return "bg-slate-500/10 text-slate-700";
        }
    };

    const filteredOffers = offers.filter((offer) => {
        const matchesSearch =
            offer.candidate_name.toLowerCase().includes(search.toLowerCase()) ||
            offer.email.toLowerCase().includes(search.toLowerCase());
        const matchesStatus =
            statusFilter === "all" || offer.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Offer Letters</h1>
                        <p className="text-muted-foreground">
                            Manage candidate offer letters and onboarding status
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => navigate("/offer-letters/create")} className="gap-2">
                            <Plus className="h-4 w-4" /> Create Offer Letter
                        </Button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="bg-gradient-to-br from-blue-500 to-blue-600 border-none shadow-md">
                        <CardContent className="p-6 flex items-center justify-between text-white">
                            <div>
                                <p className="text-blue-100 text-sm font-medium mb-1">Total Offers</p>
                                <h3 className="text-3xl font-bold">{offers.length}</h3>
                            </div>
                            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                                <FileText className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-500 to-orange-500 border-none shadow-md">
                        <CardContent className="p-6 flex items-center justify-between text-white">
                            <div>
                                <p className="text-amber-100 text-sm font-medium mb-1">Draft / Pending</p>
                                <h3 className="text-3xl font-bold">{offers.filter(o => o.status === "Draft").length}</h3>
                            </div>
                            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                                <Clock className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-purple-500 to-indigo-600 border-none shadow-md">
                        <CardContent className="p-6 flex items-center justify-between text-white">
                            <div>
                                <p className="text-purple-100 text-sm font-medium mb-1">Sent</p>
                                <h3 className="text-3xl font-bold">{offers.filter(o => o.status === "Sent").length}</h3>
                            </div>
                            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                                <Send className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-emerald-500 to-green-600 border-none shadow-md">
                        <CardContent className="p-6 flex items-center justify-between text-white">
                            <div>
                                <p className="text-emerald-100 text-sm font-medium mb-1">Accepted</p>
                                <h3 className="text-3xl font-bold">{offers.filter(o => o.status === "Accepted").length}</h3>
                            </div>
                            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                                <CheckCircle2 className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-lg border shadow-sm">
                    <div className="relative flex-1">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by name or email..."
                            className="pl-9"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="w-full sm:w-[200px]">
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger>
                                <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="Draft">Draft</SelectItem>
                                <SelectItem value="Sent">Sent</SelectItem>
                                <SelectItem value="Accepted">Accepted</SelectItem>
                                <SelectItem value="Rejected">Rejected</SelectItem>
                                <SelectItem value="Expired">Expired</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Table */}
                <div className="rounded-md border bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Candidate</TableHead>
                                <TableHead>Designation</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead>CTC (Annual)</TableHead>
                                <TableHead>Joining Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">
                                        Loading...
                                    </TableCell>
                                </TableRow>
                            ) : filteredOffers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                        No offer letters found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredOffers.map((offer) => (
                                    <TableRow key={offer.id}>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium">{offer.candidate_name}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {offer.email}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{offer.designation}</TableCell>
                                        <TableCell>{offer.department}</TableCell>
                                        <TableCell>
                                            {offer.salary_details?.ctc_annual
                                                ? `₹${offer.salary_details.ctc_annual.toLocaleString()}`
                                                : "-"}
                                        </TableCell>
                                        <TableCell>
                                            {offer.joining_date
                                                ? format(new Date(offer.joining_date), "MMM dd, yyyy")
                                                : "-"}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="secondary"
                                                className={getStatusColor(offer.status)}
                                            >
                                                {offer.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => navigate(`/offer-letters/${offer.id}`)}>
                                                        <Eye className="mr-2 h-4 w-4" /> View Details
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => navigate(`/offer-letters/edit/${offer.id}`)}>
                                                        <Edit className="mr-2 h-4 w-4" /> Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => generateOfferLetterPDF(offer)}>
                                                        <Download className="mr-2 h-4 w-4" /> Download PDF
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => {
                                                        setSelectedOffer(offer);
                                                        setIsSendDialogOpen(true);
                                                    }}>
                                                        <Send className="mr-2 h-4 w-4" /> Send Email
                                                    </DropdownMenuItem>
                                                    {offer.status === "Accepted" && (
                                                        <DropdownMenuItem className="text-emerald-600">
                                                            <UserPlus className="mr-2 h-4 w-4" /> Convert to Employee
                                                        </DropdownMenuItem>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                <SendOfferDialog
                    open={isSendDialogOpen}
                    onOpenChange={setIsSendDialogOpen}
                    offer={selectedOffer}
                    onSent={fetchOffers}
                />
            </div>
        </DashboardLayout>
    );
}
