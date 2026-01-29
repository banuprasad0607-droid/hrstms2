import { useState } from "react";
import { format } from "date-fns";
import { CalendarDays, Check, X, Filter, Search, User, Calendar } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader, DataCard, StatusBadge, EmptyState, SearchInput } from "@/components/enterprise";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  useLeaveTypes,
  useLeaveRequests,
  useUpdateLeaveRequest,
  LeaveRequest,
} from "@/hooks/useLeaveManagement";

export default function LeaveApprovals() {
  const { data: leaveTypes = [] } = useLeaveTypes();
  const { data: requests = [], isLoading } = useLeaveRequests();
  const updateRequest = useUpdateLeaveRequest();

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Rejection dialog state
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Filter requests
  const filteredRequests = requests.filter((request) => {
    const matchesStatus = statusFilter === "all" || request.status === statusFilter;
    const matchesType = typeFilter === "all" || request.leave_type_id === typeFilter;
    const matchesSearch =
      !searchQuery ||
      request.employee?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.employee?.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.reason?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesType && matchesSearch;
  });

  // Count by status
  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const approvedCount = requests.filter((r) => r.status === "approved").length;
  const rejectedCount = requests.filter((r) => r.status === "rejected").length;

  const handleApprove = (request: LeaveRequest) => {
    updateRequest.mutate({ id: request.id, status: "approved" });
  };

  const handleRejectClick = (request: LeaveRequest) => {
    setSelectedRequest(request);
    setRejectionReason("");
    setRejectDialogOpen(true);
  };

  const handleRejectConfirm = () => {
    if (selectedRequest) {
      updateRequest.mutate({
        id: selectedRequest.id,
        status: "rejected",
        rejection_reason: rejectionReason,
      });
      setRejectDialogOpen(false);
      setSelectedRequest(null);
      setRejectionReason("");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Leave Approvals"
          description="Review and approve employee leave requests"
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          <div 
            className={`bg-card border rounded-xl p-4 cursor-pointer transition-colors ${
              statusFilter === "pending" ? "border-warning ring-1 ring-warning" : "border-border"
            }`}
            onClick={() => setStatusFilter("pending")}
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <CalendarDays className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-semibold">{pendingCount}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </div>
          <div 
            className={`bg-card border rounded-xl p-4 cursor-pointer transition-colors ${
              statusFilter === "approved" ? "border-success ring-1 ring-success" : "border-border"
            }`}
            onClick={() => setStatusFilter("approved")}
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
                <Check className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-semibold">{approvedCount}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </div>
          </div>
          <div 
            className={`bg-card border rounded-xl p-4 cursor-pointer transition-colors ${
              statusFilter === "rejected" ? "border-destructive ring-1 ring-destructive" : "border-border"
            }`}
            onClick={() => setStatusFilter("rejected")}
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <X className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-semibold">{rejectedCount}</p>
                <p className="text-sm text-muted-foreground">Rejected</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <DataCard>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Leave Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {leaveTypes.map((type) => (
                  <SelectItem key={type.id} value={type.id}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex-1 min-w-[200px]">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search by employee name, department..."
              />
            </div>

            {(statusFilter !== "pending" || typeFilter !== "all" || searchQuery) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatusFilter("pending");
                  setTypeFilter("all");
                  setSearchQuery("");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        </DataCard>

        {/* Requests Table */}
        <DataCard title={`Leave Requests (${filteredRequests.length})`}>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredRequests.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No Leave Requests"
              description={
                statusFilter === "pending"
                  ? "No pending leave requests to review"
                  : "No leave requests match your filters"
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Leave Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">
                              {request.employee?.full_name || "Unknown"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {request.employee?.department || "No department"}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          style={{
                            backgroundColor: `${request.leave_type?.color}15`,
                            borderColor: request.leave_type?.color,
                            color: request.leave_type?.color,
                          }}
                        >
                          {request.leave_type?.name || "Unknown"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {format(new Date(request.from_date), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {format(new Date(request.to_date), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{request.total_days}</span>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-muted-foreground max-w-[200px] truncate" title={request.reason}>
                          {request.reason}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={request.status} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          {request.status === "pending" ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-success border-success hover:bg-success hover:text-white"
                                onClick={() => handleApprove(request)}
                                disabled={updateRequest.isPending}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-destructive border-destructive hover:bg-destructive hover:text-white"
                                onClick={() => handleRejectClick(request)}
                                disabled={updateRequest.isPending}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Reject
                              </Button>
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {request.approver?.full_name && (
                                <>By {request.approver.full_name}</>
                              )}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DataCard>
      </div>

      {/* Rejection Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this leave request.
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-4">
              <div className="bg-muted p-3 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Employee:</span>
                  <span className="font-medium">{selectedRequest.employee?.full_name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Leave Type:</span>
                  <span className="font-medium">{selectedRequest.leave_type?.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="font-medium">
                    {format(new Date(selectedRequest.from_date), "dd MMM")} -{" "}
                    {format(new Date(selectedRequest.to_date), "dd MMM yyyy")} ({selectedRequest.total_days} days)
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rejection-reason">Rejection Reason</Label>
                <Textarea
                  id="rejection-reason"
                  placeholder="Enter reason for rejection..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectConfirm}
              disabled={!rejectionReason.trim() || updateRequest.isPending}
            >
              {updateRequest.isPending ? "Rejecting..." : "Reject Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
