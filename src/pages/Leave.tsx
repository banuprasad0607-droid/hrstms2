import { useState, useEffect } from "react";
import { format, differenceInDays, isBefore } from "date-fns";
import { Calendar as CalendarIcon, Sun, HeartPulse, Wallet, MinusCircle, Upload, X, AlertTriangle } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader, DataCard, StatusBadge, EmptyState } from "@/components/enterprise";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import {
  useLeaveTypes,
  useLeaveBalances,
  useLeaveRequests,
  useCreateLeaveRequest,
  useUpdateLeaveRequest,
  useInitializeLeaveBalances,
} from "@/hooks/useLeaveManagement";

const iconMap: Record<string, React.ElementType> = {
  sun: Sun,
  "heart-pulse": HeartPulse,
  wallet: Wallet,
  "minus-circle": MinusCircle,
  calendar: CalendarIcon,
};

function LeaveBalanceCard({
  name,
  code,
  available,
  used,
  pending,
  total,
  color,
  icon,
}: {
  name: string;
  code: string;
  available: number;
  used: number;
  pending: number;
  total: number;
  color: string;
  icon: string;
}) {
  const IconComponent = iconMap[icon] || CalendarIcon;

  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div
          className="h-10 w-10 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}20` }}
        >
          <IconComponent className="h-5 w-5" style={{ color }} />
        </div>
        <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded">
          {code}
        </span>
      </div>
      <h3 className="text-sm font-medium text-muted-foreground mb-1">{name}</h3>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-semibold text-foreground">{available}</span>
        <span className="text-sm text-muted-foreground">/ {total} days</span>
      </div>
      <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
        <span>Used: {used}</span>
        {pending > 0 && (
          <span className="text-warning">Pending: {pending}</span>
        )}
      </div>
    </div>
  );
}

export default function Leave() {
  const { user, profile, isAdmin, isHrAdmin } = useAuth();
  const { data: leaveTypes = [], isLoading: typesLoading } = useLeaveTypes();
  const { data: balances = [], isLoading: balancesLoading } = useLeaveBalances();
  const { data: requests = [], isLoading: requestsLoading } = useLeaveRequests();
  const createRequest = useCreateLeaveRequest();
  const updateRequest = useUpdateLeaveRequest();
  const initBalances = useInitializeLeaveBalances();

  const [selectedLeaveType, setSelectedLeaveType] = useState<string>("");
  const [fromDate, setFromDate] = useState<Date>();
  const [toDate, setToDate] = useState<Date>();
  const [reason, setReason] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);

  const isHrOrAdmin = isAdmin || isHrAdmin;

  // Initialize leave balances if they don't exist
  useEffect(() => {
    if (user && !balancesLoading && balances.length === 0 && leaveTypes.length > 0) {
      initBalances.mutate(user.id);
    }
  }, [user, balances, balancesLoading, leaveTypes, initBalances]);

  // Calculate total days between dates
  const totalDays =
    fromDate && toDate && !isBefore(toDate, fromDate)
      ? differenceInDays(toDate, fromDate) + 1
      : 0;

  // Get selected leave type details
  const selectedType = leaveTypes.find((t) => t.id === selectedLeaveType);

  // Get balance for selected leave type
  const selectedBalance = balances.find((b) => b.leave_type_id === selectedLeaveType);
  const availableBalance = selectedBalance
    ? selectedBalance.total_days - selectedBalance.used_days - selectedBalance.pending_days
    : 0;

  // Form validation
  const isDateInvalid = fromDate && toDate && isBefore(toDate, fromDate);
  const isBalanceInsufficient =
    selectedType && !selectedType.is_paid === false && totalDays > availableBalance && selectedType.code !== "LOP";
  const isFormValid =
    selectedLeaveType &&
    fromDate &&
    toDate &&
    totalDays > 0 &&
    reason.trim() &&
    !isDateInvalid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || !fromDate || !toDate) return;

    await createRequest.mutateAsync({
      leave_type_id: selectedLeaveType,
      from_date: format(fromDate, "yyyy-MM-dd"),
      to_date: format(toDate, "yyyy-MM-dd"),
      total_days: totalDays,
      reason: reason.trim(),
    });

    // Reset form
    setSelectedLeaveType("");
    setFromDate(undefined);
    setToDate(undefined);
    setReason("");
    setAttachment(null);
  };

  // Get manager name (placeholder - would need manager relationship)
  const managerName = "HR Admin";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Leave Management"
          description="Apply for leave and track your leave balance"
        />

        {/* Leave Balance Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {leaveTypes.map((type) => {
            const balance = balances.find((b) => b.leave_type_id === type.id);
            const total = balance?.total_days ?? type.default_days;
            const used = balance?.used_days ?? 0;
            const pending = balance?.pending_days ?? 0;
            const available = Math.max(0, total - used - pending);

            return (
              <LeaveBalanceCard
                key={type.id}
                name={type.name}
                code={type.code}
                available={available}
                used={used}
                pending={pending}
                total={total}
                color={type.color}
                icon={type.icon}
              />
            );
          })}
        </div>

        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Apply Leave Form */}
          <DataCard title="Apply Leave" className="h-fit">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Leave Type */}
              <div className="space-y-2">
                <Label htmlFor="leave-type">Leave Type</Label>
                <Select value={selectedLeaveType} onValueChange={setSelectedLeaveType}>
                  <SelectTrigger id="leave-type">
                    <SelectValue placeholder="Select leave type" />
                  </SelectTrigger>
                  <SelectContent>
                    {leaveTypes.map((type) => {
                      const IconComponent = iconMap[type.icon] || CalendarIcon;
                      return (
                        <SelectItem key={type.id} value={type.id}>
                          <div className="flex items-center gap-2">
                            <IconComponent className="h-4 w-4" style={{ color: type.color }} />
                            <span>{type.name}</span>
                            <span className="text-muted-foreground">({type.code})</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* Date Range */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>From Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !fromDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {fromDate ? format(fromDate, "dd MMM yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={fromDate}
                        onSelect={setFromDate}
                        disabled={(date) => isBefore(date, new Date())}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>To Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !toDate && "text-muted-foreground",
                          isDateInvalid && "border-destructive"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {toDate ? format(toDate, "dd MMM yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={toDate}
                        onSelect={setToDate}
                        disabled={(date) =>
                          isBefore(date, fromDate || new Date())
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {isDateInvalid && (
                <p className="text-sm text-destructive">To date must be after from date</p>
              )}

              {/* Total Days */}
              {totalDays > 0 && (
                <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                  <CalendarIcon className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">
                    Total Days: <span className="text-primary">{totalDays}</span>
                  </span>
                </div>
              )}

              {/* Balance Warning */}
              {isBalanceInsufficient && (
                <div className="flex items-center gap-2 p-3 bg-warning/10 border border-warning/20 rounded-lg text-warning">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm">
                    Insufficient balance. Available: {availableBalance} days
                  </span>
                </div>
              )}

              {/* Reason */}
              <div className="space-y-2">
                <Label htmlFor="reason">Reason</Label>
                <Textarea
                  id="reason"
                  placeholder="Enter reason for leave"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                />
              </div>

              {/* Attachment (Optional) */}
              <div className="space-y-2">
                <Label>Attachment (Optional)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    className="hidden"
                    id="attachment"
                    onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById("attachment")?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload
                  </Button>
                  {attachment && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="truncate max-w-[150px]">{attachment.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => setAttachment(null)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Manager Info */}
              <div className="text-sm text-muted-foreground">
                Will be sent to: <span className="font-medium text-foreground">{managerName}</span>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={!isFormValid || createRequest.isPending}
                >
                  {createRequest.isPending ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </form>
          </DataCard>

          {/* Leave History Table */}
          <DataCard title="My Leave Requests" className="h-fit">
            {requests.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                title="No Leave Requests"
                description="You haven't applied for any leave yet"
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Days</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.slice(0, 10).map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-sm">
                            {format(new Date(request.from_date), "dd MMM")}
                            {request.from_date !== request.to_date && (
                              <> - {format(new Date(request.to_date), "dd MMM")}</>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className="text-xs font-medium px-2 py-0.5 rounded"
                            style={{
                              backgroundColor: `${request.leave_type?.color}20`,
                              color: request.leave_type?.color,
                            }}
                          >
                            {request.leave_type?.code}
                          </span>
                        </TableCell>
                        <TableCell>{request.total_days}</TableCell>
                        <TableCell>
                          <StatusBadge status={request.status} />
                        </TableCell>
                        <TableCell>
                          {request.status === "pending" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() =>
                                updateRequest.mutate({
                                  id: request.id,
                                  status: "cancelled",
                                })
                              }
                            >
                              Cancel
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </DataCard>
        </div>
      </div>
    </DashboardLayout>
  );
}
