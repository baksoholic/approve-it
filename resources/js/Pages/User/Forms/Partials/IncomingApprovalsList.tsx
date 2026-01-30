import { useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { PaginatedData } from '@/types';
import { IncomingApproval } from '@/types/forms';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import Pagination from '@/Components/Pagination';
import { EmptyState } from '@/Components/ui/empty-state';
import { Button } from '@/Components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/Components/ui/tooltip";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Eye, Check, X, Inbox } from 'lucide-react';

interface IncomingApprovalsListProps {
    approvals: PaginatedData<IncomingApproval>;
}

export default function IncomingApprovalsList({ approvals }: IncomingApprovalsListProps) {
    const [selectedApproval, setSelectedApproval] = useState<IncomingApproval | null>(null);
    const { data, setData, patch, processing, reset } = useForm({
        status: 'approved',
        note: '',
    });

    const openApprovalDialog = (approval: IncomingApproval, action: 'approved' | 'rejected') => {
        setSelectedApproval(approval);
        setData('status', action);
        setData('note', '');
    };

    const closeApprovalDialog = () => {
        setSelectedApproval(null);
        reset();
    };

    const submitApproval = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedApproval) return;

        patch(route('submissions.update-status', selectedApproval.submission.id), {
            onSuccess: () => closeApprovalDialog(),
        });
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Incoming Approvals</CardTitle>
                    <CardDescription>Documents requiring your review and approval.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                    <th className="px-6 py-4">Form</th>
                                    <th className="px-6 py-4">Submitter</th>
                                    <th className="px-6 py-4">Date</th>
                                    <th className="pl-6 pr-8 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {approvals.data.map((approval) => (
                                    <tr key={approval.id} className="hover:bg-muted/50 transition-colors">
                                        <td className="px-6 py-4 font-medium text-foreground">
                                            <div className="flex items-center gap-2">
                                                <Link href={route('submissions.show', [approval.submission.id, { source: 'approvals' }])} className="hover:underline text-primary">
                                                    {approval.submission.form?.name || 'Unknown Form'}
                                                </Link>
                                                <Badge variant="outline" className="text-muted-foreground font-normal text-[10px]">
                                                    #{approval.submission.id}
                                                </Badge>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">
                                            {approval.submission.user.name}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {new Date(approval.submission.created_at).toLocaleString()}
                                        </td>
                                        <td className="pl-6 pr-8 py-4 text-right">
                                            <div className="flex justify-end">
                                                <div className="flex items-center rounded-md border bg-white shadow-sm">
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none rounded-l-md border-r hover:bg-muted text-muted-foreground" asChild>
                                                                    <Link href={route('submissions.show', [approval.submission.id, { source: 'approvals' }])}>
                                                                        <Eye className="h-4 w-4" />
                                                                    </Link>
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>View Details</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>

                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button variant="ghost" size="icon"
                                                                    className="h-8 w-8 rounded-none border-r hover:bg-destructive/10 text-destructive hover:text-destructive-text"
                                                                    onClick={() => openApprovalDialog(approval, 'rejected')}
                                                                >
                                                                    <X className="h-4 w-4" />
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>Reject</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>

                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button variant="ghost" size="icon"
                                                                    className="h-8 w-8 rounded-none rounded-r-md hover:bg-success/10 text-success hover:text-success-text"
                                                                    onClick={() => openApprovalDialog(approval, 'approved')}
                                                                >
                                                                    <Check className="h-4 w-4" />
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>Approve</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {approvals.data.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="p-0">
                                            <EmptyState
                                                icon={Inbox}
                                                title="No pending approvals"
                                                description="You have no documents waiting for your approval."
                                                className="py-12"
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
                <CardFooter className="border-t p-4 flex justify-center">
                    <Pagination links={approvals.links} />
                </CardFooter>
            </Card>

            <Dialog open={!!selectedApproval} onOpenChange={(open) => !open && closeApprovalDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{data.status === 'approved' ? 'Approve' : 'Reject'} Submission</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to {data.status} this submission? You can add an optional note below.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitApproval} className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="note">Note / Comment</Label>
                            <Textarea
                                id="note"
                                value={data.note}
                                onChange={(e) => setData('note', e.target.value)}
                                placeholder="Add any improved remarks or rejection reasons..."
                                className="min-h-[100px] focus-visible:ring-primary focus-visible:border-primary"
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeApprovalDialog}>Cancel</Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                variant={data.status === 'approved' ? 'default' : 'destructive'}
                                className={data.status === 'approved' ? 'bg-primary hover:bg-primary/90' : ''}
                            >
                                Confirm {data.status === 'approved' ? 'Approval' : 'Rejection'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
