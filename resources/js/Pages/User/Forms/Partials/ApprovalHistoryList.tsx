import { Link } from '@inertiajs/react';
import { PaginatedData } from '@/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { SubmissionStatusBadge } from '@/Components/SubmissionStatusBadge';
import Pagination from '@/Components/Pagination';
import { EmptyState } from '@/Components/ui/empty-state';
import { History } from 'lucide-react';

interface ApprovalHistoryListProps {
    history: PaginatedData<any>;
}

export default function ApprovalHistoryList({ history }: ApprovalHistoryListProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Approval History</CardTitle>
                <CardDescription>Records of documents you have approved or rejected.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                <th className="px-6 py-4">Form</th>
                                <th className="px-6 py-4">Submitter</th>
                                <th className="px-6 py-4">Action Date</th>
                                <th className="px-6 py-4">Your Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {history.data.map((item: any) => (
                                <tr key={item.id} className="hover:bg-muted/50 transition-colors">
                                    <td className="px-6 py-4 font-medium text-foreground">
                                        <Link href={route('submissions.show', [item.submission.id, { source: 'history' }])} className="hover:underline text-primary">
                                            {item.submission.form?.name || 'Unknown Form'}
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
                                </tr>
                            ))}
                            {history.data.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-0">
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
