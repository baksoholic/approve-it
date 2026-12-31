import { Link } from '@inertiajs/react';
import { PaginatedData } from '@/types';
import { Submission } from '@/types/forms';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { SubmissionStatusBadge } from '@/Components/SubmissionStatusBadge';
import { Badge } from '@/Components/ui/badge';
import Pagination from '@/Components/Pagination';
import { EmptyState } from '@/Components/ui/empty-state';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarImage, AvatarFallback } from '@/Components/ui/avatar';
import ApprovalChainItem from '@/Components/ApprovalChainItem';
import { FileLinksMenu } from '@/Components/FileLinksMenu';

interface MySubmissionsListProps {
    submissions: PaginatedData<Submission>;
}

export default function MySubmissionsList({ submissions }: MySubmissionsListProps) {
    return (
        <Card>
            <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-base sm:text-lg">Submission History</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Track the status of your document requests.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                {/* Mobile Card Layout */}
                <div className="sm:hidden divide-y divide-slate-100">
                    {submissions.data.map(sub => (
                        <Link
                            key={sub.id}
                            href={route('submissions.show', [sub.id, { source: 'my-submissions' }])}
                            className="block p-4 hover:bg-muted/50 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-foreground truncate">{sub.subject || 'No Subject'}</p>
                                    <p className="text-xs text-primary truncate">{sub.form?.name || 'Unknown Form'}</p>
                                    <p className="text-xs text-slate-500 mt-1">
                                        {new Date(sub.created_at).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric'
                                        })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <FileLinksMenu files={sub.file_links} variant="icon" />
                                    <SubmissionStatusBadge status={sub.status} className="shrink-0" />
                                </div>
                            </div>
                            {/* Approval Progress */}
                            {sub.approvals.length > 0 && (
                                <div className="flex items-center gap-1.5 mt-3">
                                    {sub.approvals.map((app: any, idx: number) => (
                                        <div
                                            key={idx}
                                            className={cn(
                                                "h-1.5 flex-1 rounded-full",
                                                app.status === 'approved' ? "bg-success" :
                                                    app.status === 'rejected' ? "bg-destructive" : "bg-slate-200"
                                            )}
                                        />
                                    ))}
                                </div>
                            )}
                        </Link>
                    ))}
                    {submissions.data.length === 0 && (
                        <EmptyState
                            icon={Send}
                            title="No submissions found"
                            description="You haven't submitted any forms yet."
                            className="py-12"
                        />
                    )}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                <th className="px-6 py-4">Subject / Form</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Approval Chain</th>
                                <th className="px-6 py-4 text-right">Files</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {submissions.data.map(sub => (
                                <tr key={sub.id} className="hover:bg-muted/50 transition-colors">
                                    <td className="px-6 py-4">
                                        <Link href={route('submissions.show', [sub.id, { source: 'my-submissions' }])} className="hover:underline">
                                            <p className="font-medium text-foreground">{sub.subject || 'No Subject'}</p>
                                            <p className="text-xs text-primary">{sub.form?.name || 'Unknown Form'}</p>
                                        </Link>
                                    </td>
                                    <td className="px-6 py-4 text-slate-500">{new Date(sub.created_at).toLocaleDateString()}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <SubmissionStatusBadge status={sub.status} />
                                            {sub.processing_status === 'pending' && (
                                                <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                                                    Menunggu Proses
                                                </Badge>
                                            )}
                                            {sub.processing_status === 'completed' && (
                                                <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">
                                                    Selesai Diproses
                                                </Badge>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {sub.approvals.map((app: any, idx: number) => (
                                                <ApprovalChainItem key={idx} approval={app} index={idx} />
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <FileLinksMenu files={sub.file_links} variant="button" />
                                    </td>
                                </tr>
                            ))}
                            {submissions.data.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-0">
                                        <EmptyState
                                            icon={Send}
                                            title="No submissions found"
                                            description="You haven't submitted any forms yet."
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
                <Pagination links={submissions.links} />
            </CardFooter>
        </Card>
    );
}
