import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { PageProps, User } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Separator } from '@/Components/ui/separator';
import { CheckCircle2, XCircle, Clock, FileText, Activity, ArrowLeft, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { SubmissionDetail } from '@/types/forms';
import { QuestionRenderer } from '../Forms/Partials/QuestionRenderer';

export default function Show({ auth, submission }: PageProps<{ submission: SubmissionDetail }>) {

    // Helper to get status color
    // Helper to get status color classes
    const getStatusClasses = (status: string) => {
        switch (status) {
            case 'approved': return 'bg-success/15 text-success-text hover:bg-success/20';
            case 'rejected': return 'bg-destructive/15 text-destructive-text hover:bg-destructive/20';
            case 'pending': return 'bg-warning/15 text-warning-text hover:bg-warning/20';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <AuthenticatedLayout
            header={false}
        >
            <Head title={`Submission #${submission.id}`} />

            <div className="py-8 max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">

                {/* Back Button */}
                <div className="flex items-center gap-2">
                    <Link
                        href={(() => {
                            const params = new URLSearchParams(window.location.search);
                            const source = params.get('source');
                            if (source === 'my-submissions') return route('user.forms.index', { tab: 'my-submissions' });
                            if (source === 'approvals') return route('user.forms.index', { tab: 'approvals' });
                            if (source === 'history') return route('user.forms.index', { tab: 'history' });
                            return route('user.forms.index');
                        })()}
                        className="flex items-center text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        Back to {(() => {
                            const params = new URLSearchParams(window.location.search);
                            const source = params.get('source');
                            if (source === 'my-submissions') return 'My Submissions';
                            if (source === 'approvals') return 'Approvals';
                            if (source === 'history') return 'History';
                            return 'Forms';
                        })()}
                    </Link>
                </div>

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
                                                {/* Scale down slightly to fit review context if needed, or keep standard size */}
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

                    {/* --- RIGHT: Audit Log / History --- */}
                    <div className="md:col-span-1 space-y-6">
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

                        {/* Approvals */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Approval Workflow</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {submission.approvals.map((approval) => (
                                        <div key={approval.id} className="flex items-start gap-4 p-3 rounded-lg border bg-white">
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
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
