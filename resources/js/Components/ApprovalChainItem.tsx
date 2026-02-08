import { cn } from '@/lib/utils';
import { Avatar, AvatarImage, AvatarFallback } from '@/Components/ui/avatar';
import { Approval } from '@/types/forms';

interface ApprovalChainItemProps {
    approval: Approval | any; // Allow relaxed type for flexibility across different pages
    index?: number;
    className?: string;
}

export default function ApprovalChainItem({ approval, index = 0, className }: ApprovalChainItemProps) {
    return (
        <div className={cn("group relative", className)}>
            {/* Indicator Bar */}
            <div className={cn(
                "h-2 w-8 rounded-full transition-all cursor-help",
                approval.status === 'approved' ? "bg-success" :
                    approval.status === 'rejected' ? "bg-destructive" :
                        approval.status === 'returned' ? "bg-yellow-400" :
                            "bg-slate-300"
            )} />

            {/* Tooltip Popover */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex items-center gap-3 z-50 w-max bg-white text-slate-900 p-2.5 rounded-lg shadow-xl ring-1 ring-slate-200 border border-slate-100">
                <Avatar className="h-8 w-8 border border-slate-200 shadow-sm">
                    <AvatarImage
                        src={approval.user.avatar ? `/storage/${approval.user.avatar}` : ''}
                        className="object-cover"
                    />
                    <AvatarFallback className="text-[10px] bg-slate-100 text-slate-500">
                        {approval.user.name ? approval.user.name.substring(0, 2).toUpperCase() : '??'}
                    </AvatarFallback>
                </Avatar>

                <div className="flex flex-col gap-0.5 text-left">
                    <span className="text-xs font-semibold leading-none text-slate-900">
                        {approval.user.name}
                    </span>
                    <span className={cn(
                        "text-[10px] font-medium capitalize leading-none",
                        approval.status === 'approved' ? "text-green-600" :
                            approval.status === 'rejected' ? "text-red-600" :
                                approval.status === 'returned' ? "text-yellow-600" :
                                    "text-slate-500"
                    )}>
                        {approval.status} • Step {approval.order || index + 1}
                    </span>
                </div>

                {/* Arrow */}
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-white drop-shadow-sm" />
            </div>
        </div>
    );
}
