import { Link } from '@inertiajs/react';
import { PaginatedData } from '@/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { SubmissionStatusBadge } from '@/Components/SubmissionStatusBadge';
import Pagination from '@/Components/Pagination';
import { EmptyState } from '@/Components/ui/empty-state';
import { FileLinksMenu } from '@/Components/FileLinksMenu';
import { History } from 'lucide-react';

interface ApprovalHistoryListProps {
    history: PaginatedData<any>;
}

export default function ApprovalHistoryList({ history }: ApprovalHistoryListProps) {
    return (
        <Card>
            <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-base sm:text-lg">Approval History</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Records of documents you have approved or rejected.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                {/* Mobile Card Layout */}
                <div className="sm:hidden divide-y divide-slate-100">
                    {history.data.map((item: any) => (
                        <Link
                            key={item.id}
                            href={route('submissions.show', [item.submission.id, { source: 'history' }])}
                            className="block p-4 hover:bg-muted/50 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-foreground truncate">{item.submission.subject || 'No Subject'}</p>
                                    <p className="text-xs text-primary truncate">{item.submission.form?.name || 'Unknown Form'}</p>
                                    <p className="text-xs text-slate-500 mt-1">
                                        by {item.submission.user.name}
                                    </p>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        {new Date(item.updated_at).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric'
                                        })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <FileLinksMenu files={item.submission.file_links} variant="icon" />
                                    <SubmissionStatusBadge status={item.status} className="shrink-0" />
                                </div>
                            </div>
                        </Link>
                    ))}
                    {history.data.length === 0 && (
                        <EmptyState
                            icon={History}
                            title="No history found"
                            description="You haven't approved or rejected any documents yet."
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
                                <th className="px-6 py-4">Submitter</th>
                                <th className="px-6 py-4">Action Date</th>
                                <th className="px-6 py-4">Your Action</th>
                                <th className="px-6 py-4 text-right">Files</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {history.data.map((item: any) => (
                                <tr key={item.id} className="hover:bg-muted/50 transition-colors">
                                    <td className="px-6 py-4">
                                        <Link href={route('submissions.show', [item.submission.id, { source: 'history' }])} className="hover:underline">
                                            <p className="font-medium text-foreground">{item.submission.subject || 'No Subject'}</p>
                                            <p className="text-xs text-primary">{item.submission.form?.name || 'Unknown Form'}</p>
                                        </Link>
                                        <div className="text-xs text-slate-500 mt-0.5">#{item.submission.id}</div>
                                    </td>
                                    <td className="px-6 py-4 text-slate-600">
                                        {item.submission.user.name}
                                    </td>
                                    <td className="px-6 py-4 text-slate-500">
                                        {new Date(item.updated_at).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <SubmissionStatusBadge status={item.status} />
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <FileLinksMenu files={item.submission.file_links} variant="button" />
                                    </td>
                                </tr>
                            ))}
                            {history.data.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-0">
                                        <EmptyState
                                            icon={History}
                                            title="No history found"
                                            description="You haven't approved or rejected any documents yet."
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
                <Pagination links={history.links} />
            </CardFooter>
        </Card>
    );
}
