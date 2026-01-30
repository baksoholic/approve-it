import { Link } from '@inertiajs/react';
import { PaginatedData } from '@/types';
import { Submission } from '@/types/forms';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { SubmissionStatusBadge } from '@/Components/SubmissionStatusBadge';
import Pagination from '@/Components/Pagination';
import { EmptyState } from '@/Components/ui/empty-state';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MySubmissionsListProps {
    submissions: PaginatedData<Submission>;
}

export default function MySubmissionsList({ submissions }: MySubmissionsListProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Submission History</CardTitle>
                <CardDescription>Track the status of your document requests.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                <th className="px-6 py-4">Form</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Approval Chain</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {submissions.data.map(sub => (
                                <tr key={sub.id} className="hover:bg-muted/50 transition-colors">
                                    <td className="px-6 py-4 font-medium text-foreground">
                                        <Link href={route('submissions.show', [sub.id, { source: 'my-submissions' }])} className="hover:underline text-primary">
                                            {sub.form?.name || 'Unknown Form'}
                                        </Link>
                                    </td>
                                    <td className="px-6 py-4 text-slate-500">{new Date(sub.created_at).toLocaleDateString()}</td>
                                    <td className="px-6 py-4">
                                        <SubmissionStatusBadge status={sub.status} />
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {sub.approvals.map((app: any, idx: number) => (
                                                <div key={idx} className="group relative">
                                                    <div className={cn(
                                                        "h-2 w-8 rounded-full transition-all",
                                                        app.status === 'approved' ? "bg-success" :
                                                            app.status === 'rejected' ? "bg-destructive" : "bg-slate-300"
                                                    )} />
                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 w-max bg-black text-white text-[10px] px-2 py-1 rounded">
                                                        {app.user.name}: {app.status}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {submissions.data.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-0">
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
