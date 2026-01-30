import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps, PaginatedData } from '@/types';
import { Form, Submission } from '@/types/forms';
import { Badge } from '@/Components/ui/badge';
import Pagination from '@/Components/Pagination';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { CheckCircle2, Clock, XCircle, ArrowLeft, Eye, Mail, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { EmptyState } from '@/Components/ui/empty-state';
import React from 'react';

export default function Submissions({ auth, form, submissions, filters }: PageProps<{
    form: Form,
    submissions: PaginatedData<Submission>,
    filters: { search?: string }
}>) {
    const [search, setSearch] = React.useState(filters.search || '');
    const router = import('@inertiajs/react').then(m => m.router);

    // Debounce search
    React.useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (search !== (filters.search || '')) {
                import('@inertiajs/react').then(m => m.router.get(route('admin.forms.submissions', form.id), { search }, {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                }));
            }
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [search, form.id]);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        Submissions: {form.name}
                    </h2>
                    <Button variant="ghost" size="sm" className="h-8 gap-1 text-muted-foreground hover:bg-success/10 hover:text-success-text" asChild>
                        <Link href={route('admin.forms.index')}>
                            <ArrowLeft className="h-4 w-4" />
                            Back to Forms
                        </Link>
                    </Button>
                </div>
            }
        >
            <Head title={`Submissions - ${form.name}`} />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                <Card className="border-slate-200">
                    <CardHeader>
                        <CardTitle>All Submissions</CardTitle>
                        <CardDescription>
                            Viewing all entries submitted for <strong>{form.name}</strong>.
                        </CardDescription>
                    </CardHeader>
                    <div className="p-6 pt-0">
                        <div className="relative max-w-sm">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Search by submitter or subject..."
                                className="pl-9"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                        <th className="px-6 py-4">Submitter</th>
                                        <th className="px-6 py-4">Subject</th>
                                        <th className="px-6 py-4">Submitted At</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Approvals</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {submissions.data.map(sub => (
                                        <tr key={sub.id} className="hover:bg-muted/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-slate-900">{sub.user?.name}</span>
                                                    <span className="text-xs text-slate-500 flex items-center gap-1">
                                                        <Mail className="h-3 w-3" /> {sub.user?.email}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="font-medium text-slate-900 line-clamp-1 max-w-[200px]" title={sub.subject || ''}>
                                                    {sub.subject || <span className="text-slate-400 italic">No Subject</span>}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500">
                                                {new Date(sub.created_at).toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4">
                                                <Badge variant={
                                                    sub.status === 'approved' ? 'default' :
                                                        sub.status === 'rejected' ? 'destructive' : 'secondary'
                                                } className={cn(
                                                    "capitalize shadow-none font-normal",
                                                    sub.status === 'approved' && "bg-success/15 text-success-text hover:bg-success/15 hover:text-success-text",
                                                    sub.status === 'rejected' && "bg-destructive/15 text-destructive-text hover:bg-destructive/15 hover:text-destructive-text",
                                                    sub.status === 'pending' && "bg-warning/15 text-warning-text hover:bg-warning/15 hover:text-warning-text"
                                                )}>
                                                    {sub.status === 'approved' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                                                    {sub.status === 'rejected' && <XCircle className="mr-1 h-3 w-3" />}
                                                    {sub.status === 'pending' && <Clock className="mr-1 h-3 w-3" />}
                                                    {sub.status}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {sub.approvals?.map((app: any, idx: number) => (
                                                        <div key={idx} className="group relative">
                                                            <div className={cn(
                                                                "h-2 w-6 rounded-full transition-all",
                                                                app.status === 'approved' ? "bg-success" :
                                                                    app.status === 'rejected' ? "bg-destructive" : "bg-slate-200"
                                                            )} title={`${app.user?.name}: ${app.status}`} />
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <Button variant="ghost" size="sm" asChild className="text-primary hover:text-primary hover:bg-primary/10">
                                                    <Link href={route('submissions.show', [sub.id, { source: 'admin-submissions', form_id: form.id }])}>
                                                        <Eye className="mr-2 h-4 w-4" /> View Details
                                                    </Link>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {submissions.data.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="p-0">
                                                <EmptyState
                                                    icon={Eye}
                                                    title="No submissions yet"
                                                    description="This form hasn't received any entries yet."
                                                    className="py-12"
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                    {(submissions.links && submissions.links.length > 3) && (
                        <div className="border-t p-4 flex justify-center">
                            <Pagination links={submissions.links} />
                        </div>
                    )}
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}

// Helper for consistency if needed, but Submissions usually has its own specific needs
interface SubmissionsProps {
    form: Form;
    submissions: PaginatedData<Submission>;
}
