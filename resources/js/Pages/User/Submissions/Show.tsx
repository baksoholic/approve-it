import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { CheckCircle2, XCircle, Clock, Activity, ArrowLeft, Check, X, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { SubmissionDetail } from '@/types/forms';
import { QuestionRenderer } from '../Forms/Partials/QuestionRenderer';
import { useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';

export default function Show({ auth, submission }: PageProps<{ submission: SubmissionDetail }>) {
    const [actionType, setActionType] = useState<'approved' | 'rejected' | null>(null);
    const { data, setData, patch, processing, reset, errors } = useForm({
        status: 'approved',
        note: '',
    });

    // Helper to get status color
    const getStatusClasses = (status: string) => {
        switch (status) {
            case 'approved': return 'bg-success/15 text-success-text hover:bg-success/20';
            case 'rejected': return 'bg-destructive/15 text-destructive-text hover:bg-destructive/20';
            case 'pending': return 'bg-warning/15 text-warning-text hover:bg-warning/20';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    // Check if current user is a pending approver
    const myPendingApproval = submission.approvals.find(
        app => app.user.id === auth.user.id && app.status === 'pending'
    );

    const openDialog = (type: 'approved' | 'rejected') => {
        setActionType(type);
        setData('status', type);
        setData('note', '');
    };

    const closeDialog = () => {
        setActionType(null);
        reset();
    };

    const submitApproval = (e: React.FormEvent) => {
        e.preventDefault();
        patch(route('submissions.update-status', submission.id), {
            onSuccess: () => closeDialog(),
        });
    };

    // Determine source for back button
    const { backRoute, backLabel } = (() => {
        const params = new URLSearchParams(window.location.search);
        const source = params.get('source');

        if (source === 'my-submissions') return { backRoute: route('user.forms.index', { tab: 'my-submissions' }), backLabel: 'My Submissions' };
        if (source === 'approvals') return { backRoute: route('user.forms.index', { tab: 'approvals' }), backLabel: 'Approvals' };
        if (source === 'history') return { backRoute: route('user.forms.index', { tab: 'history' }), backLabel: 'History' };
        if (source === 'admin-submissions') {
            const formId = params.get('form_id');
            return {
                backRoute: formId ? route('admin.forms.submissions', formId) : route('admin.forms.index'),
                backLabel: 'Submissions List'
            };
        }
        return { backRoute: route('user.forms.index'), backLabel: 'Forms' };
    })();

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        Submission #{submission.id}
                    </h2>
                    <Button variant="ghost" size="sm" className="h-8 gap-1 text-muted-foreground hover:bg-success/10 hover:text-success-text" asChild>
                        <Link href={backRoute}>
                            <ArrowLeft className="h-4 w-4" />
                            Back to {backLabel}
                        </Link>
                    </Button>
                </div>
            }
        >
            <Head title={`Submission #${submission.id}`} />

            <div className="py-6 max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* --- LEFT: Submission Details --- */}
                    <div className="md:col-span-2 space-y-6 min-w-0">
                        <Card className="border-none shadow-sm bg-white">
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle className="text-xl">Submission #{submission.id}</CardTitle>
                                        <CardDescription>{submission.form.name} • by {submission.user.name}</CardDescription>
                                    </div>
                                    <Badge className={cn("capitalize shadow-none font-normal", getStatusClasses(submission.status))}>
                                        {submission.status === 'approved' && <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />}
                                        {submission.status === 'rejected' && <XCircle className="mr-1.5 h-3.5 w-3.5" />}
                                        {submission.status === 'pending' && <Clock className="mr-1.5 h-3.5 w-3.5" />}
                                        {submission.status}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-0 px-0">
                                {/* Render Form Fields */}
                                <div className="divide-y divide-gray-100">
                                    {submission.form.fields.map((field, index) => {
                                        // Find value
                                        const submissionValue = submission.values.find(v => v.form_field_id === field.id);
                                        let rawValue = submissionValue?.value;

                                        // Parse JSON if needed
                                        let parsedValue = rawValue;
                                        if (rawValue && (field.type === 'checkbox' || field.type === 'file')) {
                                            try {
                                                parsedValue = JSON.parse(rawValue);
                                            } catch (e) {
                                                // Fallback to raw string
                                            }
                                        }

                                        return (
                                            <div key={field.id} className="py-2">
                                                <QuestionRenderer
                                                    field={field}
                                                    stepNumber={index + 1}
                                                    value={parsedValue}
                                                    onChange={() => { }} // No-op
                                                    readOnly={true}
                                                    submissionId={submission.id}
                                                    valueId={submissionValue?.id}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>

                    </div>

                    {/* --- RIGHT: Actions & History --- */}
                    <div className="md:col-span-1 space-y-6">

                        {/* 1. Action Card (Visible only if pending approval) */}
                        {myPendingApproval && (
                            <Alert className="border-primary/20 bg-primary/5">
                                <AlertCircle className="h-4 w-4 text-primary" />
                                <AlertTitle className="text-primary font-semibold">Action Required</AlertTitle>
                                <AlertDescription className="mt-2">
                                    <p className="text-sm text-gray-600 mb-3">
                                        This submission is waiting for your review (Step {myPendingApproval.order}).
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            onClick={() => openDialog('approved')}
                                            className="w-full bg-primary hover:bg-primary/90 text-white"
                                        >
                                            <Check className="mr-2 h-4 w-4" /> Approve
                                        </Button>
                                        <Button
                                            onClick={() => openDialog('rejected')}
                                            variant="destructive"
                                            className="w-full"
                                        >
                                            <X className="mr-2 h-4 w-4" /> Reject
                                        </Button>
                                    </div>
                                </AlertDescription>
                            </Alert>
                        )}

                        {/* 2. Approval Workflow (Moved Up) */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Approval Workflow</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {submission.approvals.map((approval) => (
                                        <div key={approval.id} className={cn(
                                            "flex items-start gap-4 p-3 rounded-lg border",
                                            approval.id === myPendingApproval?.id ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20" : "bg-white border-gray-100"
                                        )}>
                                            <div className={`mt-1 h-2 w-2 rounded-full ring-4 ring-opacity-20 flex-shrink-0 ${approval.status === 'approved' ? 'bg-green-500 ring-green-500' :
                                                approval.status === 'rejected' ? 'bg-red-500 ring-red-500' :
                                                    'bg-yellow-500 ring-yellow-500'
                                                }`} />
                                            <div className="flex-1 space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <p className="font-medium text-sm">{approval.user.name}</p>
                                                    <span className="text-xs text-gray-500">
                                                        Step {approval.order}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className={cn(
                                                        "text-xs capitalize font-normal border-transparent",
                                                        approval.status === 'approved' && "bg-success/15 text-success-text",
                                                        approval.status === 'rejected' && "bg-destructive/15 text-destructive-text",
                                                        approval.status === 'pending' && "bg-warning/15 text-warning-text"
                                                    )}>
                                                        {approval.status === 'approved' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                                                        {approval.status === 'rejected' && <XCircle className="mr-1 h-3 w-3" />}
                                                        {approval.status === 'pending' && <Clock className="mr-1 h-3 w-3" />}
                                                        {approval.status}
                                                    </Badge>
                                                    {approval.status !== 'pending' && (
                                                        <span className="text-xs text-gray-400">
                                                            {format(new Date(approval.updated_at), 'PPP p')}
                                                        </span>
                                                    )}
                                                </div>
                                                {approval.note && (
                                                    <p className="text-sm text-gray-600 italic bg-gray-50 p-2 rounded mt-2">
                                                        "{approval.note}"
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* 3. Audit Log (Moved Down) */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-2">
                                    <Activity className="h-5 w-5 text-blue-600" />
                                    <CardTitle className="text-lg">Audit Trail</CardTitle>
                                </div>
                                <CardDescription>Full history of changes</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="relative border-l border-gray-200 ml-3 space-y-8 pb-4">
                                    {submission.activity_logs.map((log) => (
                                        <div key={log.id} className="relative pl-6">
                                            {/* Dot */}
                                            <span className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${log.action === 'created' ? 'bg-blue-500' :
                                                log.action === 'approved' ? 'bg-green-500' :
                                                    log.action === 'rejected' ? 'bg-red-500' :
                                                        'bg-gray-400'
                                                }`} />

                                            <div className="flex flex-col gap-1">
                                                <span className="text-xs text-gray-400 font-mono">
                                                    {format(new Date(log.created_at), 'MMM d, p')}
                                                </span>
                                                <p className="text-sm font-medium text-gray-900">
                                                    {log.user.name}
                                                </p>
                                                <p className="text-sm text-gray-600 break-words">
                                                    {log.description}
                                                </p>
                                                <Badge variant="outline" className={cn(
                                                    "w-fit text-[10px] px-1.5 py-0 h-4 mt-1 capitalize font-normal border-transparent",
                                                    log.action === 'approved' && "bg-success/15 text-success-text",
                                                    log.action === 'rejected' && "bg-destructive/15 text-destructive-text",
                                                    log.action === 'created' && "bg-blue-50 text-blue-600"
                                                )}>
                                                    {log.action}
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}

                                    {submission.activity_logs.length === 0 && (
                                        <div className="text-sm text-gray-400 italic pl-6">
                                            No activity recorded.
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Approval Dialog */}
            <Dialog open={!!actionType} onOpenChange={(open) => !open && closeDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{actionType === 'approved' ? 'Approve' : 'Reject'} Submission</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to {actionType} this submission?
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitApproval} className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="note">Note / Comment (Optional)</Label>
                            <Textarea
                                id="note"
                                value={data.note}
                                onChange={(e) => setData('note', e.target.value)}
                                placeholder="Add any remarks..."
                                className="min-h-[100px] focus-visible:ring-primary focus-visible:border-primary"
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                variant={actionType === 'approved' ? 'default' : 'destructive'}
                                className={actionType === 'approved' ? 'bg-primary hover:bg-primary/90' : ''}
                            >
                                Confirm {actionType === 'approved' ? 'Approval' : 'Rejection'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
