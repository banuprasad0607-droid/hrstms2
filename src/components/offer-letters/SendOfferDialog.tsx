import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Send, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface SendOfferDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    offer: any;
    onSent: () => void;
}

export function SendOfferDialog({ open, onOpenChange, offer, onSent }: SendOfferDialogProps) {
    const [loading, setLoading] = useState(false);

    if (!offer) return null;

    const subject = `Offer of Employment - ${offer.designation} at RStock Tracker`;
    const body = `Dear ${offer.candidate_name},

We are pleased to offer you the position of ${offer.designation}.
Please find attached your official offer letter.

We look forward to having you on board!

Best regards,
HR Team`;

    const handleSend = async () => {
        try {
            setLoading(true);

            // 1. Simulate API call / Email sending
            await new Promise((resolve) => setTimeout(resolve, 1500));

            // 2. Update status in database
            const { error } = await (supabase as any)
                .from("offer_letters")
                .update({ status: "Sent", updated_at: new Date().toISOString() })
                .eq("id", offer.id);

            if (error) throw error;

            // 3. Open Mail Client (fallback for real sending)
            const mailtoLink = `mailto:${offer.email}?subject=${encodeURIComponent(
                subject
            )}&body=${encodeURIComponent(body)}`;
            window.location.href = mailtoLink;

            toast.success("Offer marked as Sent and email client opened!");
            onSent();
            onOpenChange(false);
        } catch (error: any) {
            console.error("Error sending offer:", error);
            toast.error("Failed to update status");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[525px]">
                <DialogHeader>
                    <DialogTitle>Send Offer Letter</DialogTitle>
                    <DialogDescription>
                        This will mark the offer as "Sent" and open your default email client.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label className="text-right">To</Label>
                        <Input value={offer.email} disabled className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label className="text-right">Subject</Label>
                        <Input value={subject} readOnly className="col-span-3" />
                    </div>
                    <div className="grid gap-2">
                        <Label>Email Content</Label>
                        <Textarea value={body} readOnly className="h-[200px]" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleSend} disabled={loading}>
                        {loading ? (
                            "Sending..."
                        ) : (
                            <>
                                <Send className="mr-2 h-4 w-4" /> Send Offer
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
