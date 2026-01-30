import { Badge } from '@/Components/ui/badge';
import { CheckCircle2, Clock, XCircle, Undo2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SubmissionStatusBadgeProps {
    status: 'pending' | 'approved' | 'rejected' | 'returned' | string;
    className?: string;
}

/**
 * A unified status badge component for submissions.
 * Ensures consistent styling and labeling across the application.
 * - "pending" is displayed as "In Progress"
 * - "returned" has a distinct orange color and icon
 */
export function SubmissionStatusBadge({ status, className }: SubmissionStatusBadgeProps) {
    const config = {
        pending: {
            label: 'In Progress',
            icon: Clock,
            badgeClass: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
        },
        approved: {
            label: 'Approved',
            icon: CheckCircle2,
            badgeClass: 'bg-success/15 text-success-text hover:bg-success/20',
        },
        rejected: {
            label: 'Rejected',
            icon: XCircle,
            badgeClass: 'bg-destructive/15 text-destructive-text hover:bg-destructive/20',
        },
        returned: {
            label: 'Returned',
            icon: Undo2,
            badgeClass: 'bg-orange-100 text-orange-700 hover:bg-orange-200',
        },
    };

    const currentConfig = config[status as keyof typeof config] || {
        label: status,
        icon: null,
        badgeClass: 'bg-gray-100 text-gray-800',
    };

    const Icon = currentConfig.icon;

    return (
        <Badge
            variant="secondary"
            className={cn(
                "capitalize shadow-none font-normal",
                currentConfig.badgeClass,
                className
            )}
        >
            {Icon && <Icon className="mr-1 h-3 w-3" />}
            {currentConfig.label}
        </Badge>
    );
}
