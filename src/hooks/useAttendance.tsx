import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export interface AttendanceRecord {
    id: string;
    employee_id: string;
    date: string;
    clock_in: string;
    clock_out: string | null;
    status: string;
}

export function useAttendance() {
    const [attendance, setAttendance] = useState<AttendanceRecord | null>(null);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const { toast } = useToast();

    // Helper to get local date string YYYY-MM-DD
    const getLocalDateString = () => {
        const date = new Date();
        const offset = date.getTimezoneOffset();
        const localDate = new Date(date.getTime() - (offset * 60 * 1000));
        return localDate.toISOString().split('T')[0];
    };

    const fetchTodayAttendance = async () => {
        if (!user) return;

        try {
            const today = getLocalDateString();

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { data, error } = await supabase
                .from('attendance' as any)
                .select('*')
                .eq('employee_id', user.id)
                .eq('date', today)
                .maybeSingle();

            if (error) throw error;
            setAttendance(data as unknown as AttendanceRecord | null);
        } catch (error) {
            console.error('Error fetching attendance:', error);
        } finally {
            setLoading(false);
        }
    };

    const clockIn = async () => {
        if (!user) return;

        try {
            const today = getLocalDateString();

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error } = await supabase
                .from('attendance' as any)
                .insert([
                    {
                        employee_id: user.id,
                        status: 'present',
                        date: today // Force local date
                    }
                ]);

            if (error) throw error;

            toast({
                title: "Clocked In",
                description: `Successfully clocked in at ${format(new Date(), 'h:mm a')}`,
            });
            await fetchTodayAttendance();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive",
            });
        }
    };

    const clockOut = async () => {
        if (!user || !attendance) return;

        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error } = await supabase
                .from('attendance' as any)
                .update({ clock_out: new Date().toISOString() })
                .eq('id', attendance.id);

            if (error) throw error;

            toast({
                title: "Clocked Out",
                description: `Successfully clocked out at ${format(new Date(), 'h:mm a')}`,
            });
            await fetchTodayAttendance();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive",
            });
        }
    };

    useEffect(() => {
        if (user) {
            fetchTodayAttendance();
        }
    }, [user]);

    return { attendance, loading, clockIn, clockOut, refreshAttendance: fetchTodayAttendance };
}
