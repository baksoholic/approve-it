import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps, User } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Separator } from '@/Components/ui/separator';
import { CheckCircle2, XCircle, Clock, FileText, Activity, ArrowLeft, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

interface ActivityLog {
    id: number;
    user: User;
    action: string;
    description: string;
    created_at: string;
}

interface Approval {
    id: number;
    user: User;
    status: 'pending' | 'approved' | 'rejected';
    note: string | null;
    updated_at: string;
    order: number;
}

interface FormField {
    id: number;
    label: string;
    name: string;
    type: string;
}

interface SubmissionValue {
    id: number;
    form_field_id: number;
    value: string;
    field: FormField;
}

interface Submission {
    id: number;
    form: {
        name: string;
        description: string;
    };
    user: User;
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
    values: SubmissionValue[];
    approvals: Approval[];
    activity_logs: ActivityLog[];
}

export default function Show({ auth, submission }: PageProps<{ submission: Submission }>) {

    // Helper to get status color
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'approved': return 'bg-green-100 text-green-800 hover:bg-green-200';
            case 'rejected': return 'bg-red-100 text-red-800 hover:bg-red-200';
            case 'pending': return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    // Helper to render value based on type
    const renderValue = (val: SubmissionValue) => {
        if (!val.value) return <span className="text-gray-400 italic">No answer</span>;

        if (val.field.type === 'file') {
            // Check if JSON (new format) or string
            try {
                const fileData = JSON.parse(val.value);
                if (fileData.original_name) {
                    return (
                        <div className="flex items-center gap-2 text-blue-600">
                            <FileText className="h-4 w-4" />
                            <span>{fileData.original_name}</span>
                        </div>
                    );
                }
            } catch (e) {
                // Legacy or simple string path
                return <span className="break-all">{val.value}</span>;
            }
        }

        if (val.field.type === 'url') {
            return (
                <a href={val.value} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline">
                    {val.value}
                    <ExternalLink className="h-3 w-3" />
                </a>
            );
        }

        if (val.field.type === 'date') {
            try {
                return <span>{format(new Date(val.value), 'PPP')}</span>;
            } catch (e) {
                return <span>{val.value}</span>;
            }
        }

        if (val.field.type === 'checkbox' || val.field.type === 'select') {
            try {
                const parsed = JSON.parse(val.value);
                if (Array.isArray(parsed)) return parsed.join(', ');
                return String(parsed);
            } catch (e) {
                return val.value;
            }
        }

        return <span className="whitespace-pre-wrap">{val.value}</span>;
    };

    return (
        <AuthenticatedLayout
            header={false}
        >
            <Head title={`Submission #${submission.id}`} />

            <div className="py-8 max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">

                {/* Back Button */}
                <div className="flex items-center gap-2">
                    <Link href={route('dashboard')} className="flex items-center text-gray-500 hover:text-gray-700 transition-colors">
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        Back to Dashboard
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* --- LEFT: Submission Details --- */}
                    <div className="md:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle className="text-xl">Submission #{submission.id}</CardTitle>
                                        <CardDescription>{submission.form.name} • by {submission.user.name}</CardDescription>
                                    </div>
                                    <Badge className={getStatusColor(submission.status)}>
                                        {submission.status.toUpperCase()}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid gap-6">
                                    {submission.values.map((val) => (
                                        <div key={val.id} className="space-y-1">
                                            <h4 className="text-sm font-medium text-gray-500">{val.field.label}</h4>
                                            <div className="text-gray-900 border rounded-lg p-3 bg-gray-50/50">
                                                {renderValue(val)}
                                            </div>
                                        </div>
                                    ))}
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
                                    {submission.approvals.map((approval, index) => (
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
                                                    <Badge variant="outline" className={`text-xs ${approval.status === 'approved' ? 'text-green-700 bg-green-50 border-green-200' :
                                                            approval.status === 'rejected' ? 'text-red-700 bg-red-50 border-red-200' :
                                                                'text-yellow-700 bg-yellow-50 border-yellow-200'
                                                        }`}>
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

                    {/* --- RIGHT: Audit Log / History --- */}
                    <div className="md:col-span-1">
                        <Card className="sticky top-6">
                            <CardHeader>
                                <div className="flex items-center gap-2">
                                    <Activity className="h-5 w-5 text-blue-600" />
                                    <CardTitle className="text-lg">Audit Trail</CardTitle>
                                </div>
                                <CardDescription>Full history of changes</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="relative border-l border-gray-200 ml-3 space-y-8 pb-4">
                                    {submission.activity_logs.map((log, index) => (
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
                                                <Badge variant="outline" className="w-fit text-[10px] px-1.5 py-0 h-4 mt-1">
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
        </AuthenticatedLayout>
    );
}
