import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import { Button } from '@/Components/ui/button';
import { Badge } from "@/Components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/Components/ui/dropdown-menu";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/Components/ui/tabs";
import { MoreHorizontal, FileText, Trash2, AlertTriangle } from 'lucide-react';
import { EmptyState } from '@/Components/ui/empty-state';
import { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/Components/ui/alert-dialog";

interface Form {
    id: number;
    name: string;
    description: string;
    submissions_count: number;
    is_active: boolean;
    deleted_at?: string;
}

export default function Index({ auth, forms, trashedForms }: PageProps<{ forms: Form[], trashedForms: Form[] }>) {
    const { flash } = usePage().props as any;

    const [confirmingDeletion, setConfirmingDeletion] = useState(false);
    const [confirmingPermanentDeletion, setConfirmingPermanentDeletion] = useState(false);
    const [selectedForm, setSelectedForm] = useState<Form | null>(null);

    const openDeleteModal = (form: Form) => {
        setSelectedForm(form);
        setConfirmingDeletion(true);
    };

    const openPermanentDeleteModal = (form: Form) => {
        setSelectedForm(form);
        setConfirmingPermanentDeletion(true);
    };

    const handleDelete = () => {
        if (!selectedForm) return;

        router.delete(route('admin.forms.destroy', selectedForm.id), {
            onSuccess: () => {
                setConfirmingDeletion(false);
                setSelectedForm(null);
            }
        });
    };

    const handlePermanentDelete = () => {
        if (!selectedForm) return;

        router.delete(route('admin.forms.force-delete', selectedForm.id), {
            onSuccess: () => {
                setConfirmingPermanentDeletion(false);
                setSelectedForm(null);
            }
        });
    };

    return (
        <>
            <AuthenticatedLayout
                header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Manage Forms</h2>}
            >
                <Head title="Forms" />

                <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">

                    <Tabs defaultValue="forms" className="w-full">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 border-b border-gray-200">
                            <TabsList className="bg-transparent p-0 h-auto justify-start border-b-0 w-full sm:w-auto -mb-px">
                                <TabsTrigger
                                    value="forms"
                                    className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors"
                                >
                                    Forms
                                </TabsTrigger>
                                <TabsTrigger
                                    value="trash"
                                    className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors"
                                >
                                    Trash
                                </TabsTrigger>
                            </TabsList>

                            <div className="flex items-center mb-1">
                                {auth.user.role?.key === 'superadmin' && (
                                    <Button asChild>
                                        <Link href={route('admin.forms.create')}>
                                            Create Form
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>

                        <TabsContent value="forms" className="mt-0 outline-none">
                            <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100">
                                {forms.length > 0 ? (
                                    <div className="divide-y divide-gray-100">
                                        {forms.map((form) => (
                                            <div
                                                key={form.id}
                                                className="p-4 sm:px-6 hover:bg-gray-50/50 transition-colors flex items-center justify-between group"
                                            >
                                                <div className="flex flex-col gap-1 min-w-0">
                                                    <h3 className="font-semibold text-gray-900 text-sm sm:text-base truncate pr-4 group-hover:text-primary transition-colors">
                                                        {form.name}
                                                    </h3>
                                                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                                        <span>{form.submissions_count} submissions</span>
                                                        <span>&middot;</span>
                                                        <span>Edited a day ago</span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 shrink-0">
                                                    <Badge
                                                        variant="secondary"
                                                        className={form.is_active
                                                            ? "bg-green-50 text-green-700 hover:bg-green-100 border-0 font-normal hidden sm:inline-flex"
                                                            : "bg-gray-50 text-gray-500 hover:bg-gray-100 border-0 font-normal hidden sm:inline-flex"
                                                        }
                                                    >
                                                        {form.is_active ? 'Active' : 'Inactive'}
                                                    </Badge>

                                                    {/* Dropdown Menu - Only show full actions if superadmin, view submissions mainly for archiver */}
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-black transition-colors">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                                <span className="sr-only">Open menu</span>
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-40">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            {auth.user.role?.key === 'superadmin' && (
                                                                <DropdownMenuItem asChild>
                                                                    <Link href={route('admin.forms.edit', form.id)} className="w-full cursor-pointer">
                                                                        Edit Form
                                                                    </Link>
                                                                </DropdownMenuItem>
                                                            )}
                                                            <DropdownMenuItem asChild>
                                                                <Link href={route('admin.forms.submissions', form.id)} className="w-full cursor-pointer">
                                                                    View Submissions
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            {auth.user.role?.key === 'superadmin' && (
                                                                <>
                                                                    <DropdownMenuItem asChild>
                                                                        <Link
                                                                            href={route('admin.forms.toggle-status', form.id)}
                                                                            method="patch"
                                                                            as="button"
                                                                            className="w-full cursor-pointer text-left"
                                                                        >
                                                                            Mark as {form.is_active ? 'Inactive' : 'Active'}
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem
                                                                        className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
                                                                        onSelect={() => openDeleteModal(form as Form)}
                                                                    >
                                                                        Delete
                                                                    </DropdownMenuItem>
                                                                </>
                                                            )}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="border border-dashed rounded-xl">
                                        <EmptyState
                                            icon={FileText}
                                            title="No forms created"
                                            description="You haven't created any forms yet. Start by creating a new form to collect responses."
                                            action={
                                                auth.user.role?.key === 'superadmin' ? (
                                                    <Button asChild>
                                                        <Link href={route('admin.forms.create')}>
                                                            Create Form
                                                        </Link>
                                                    </Button>
                                                ) : null
                                            }
                                        />
                                    </div>
                                )}
                            </div>
                        </TabsContent>

                        <TabsContent value="trash" className="mt-0 outline-none">
                            <p className="text-sm text-gray-500 mb-6 mt-4">
                                You can restore any form deleted within the last 30 days.
                            </p>

                            <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100">
                                {trashedForms.length > 0 ? (
                                    <div className="divide-y divide-gray-100">
                                        {trashedForms.map((form) => (
                                            <div
                                                key={form.id}
                                                className="p-4 sm:px-6 hover:bg-gray-50/50 transition-colors flex items-center justify-between group"
                                            >
                                                <div className="flex flex-col gap-1 min-w-0">
                                                    <h3 className="font-semibold text-gray-900 text-sm sm:text-base truncate pr-4">
                                                        {form.name}
                                                    </h3>
                                                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                                        <span>{form.submissions_count} submissions</span>
                                                        <span>&middot;</span>
                                                        <span>Deleted {new Date(form.deleted_at || '').toLocaleDateString()}</span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 shrink-0">
                                                    <Badge
                                                        variant="secondary"
                                                        className="bg-gray-100 text-gray-600 hover:bg-gray-200 border-0 font-normal hidden sm:inline-flex"
                                                    >
                                                        Draft
                                                    </Badge>

                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-black transition-colors">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                                <span className="sr-only">Open menu</span>
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-40">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            <DropdownMenuItem asChild className="cursor-pointer">
                                                                <Link
                                                                    href={route('admin.forms.restore', form.id)}
                                                                    method="patch"
                                                                    as="button"
                                                                    className="w-full"
                                                                >
                                                                    Restore
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
                                                                onSelect={() => openPermanentDeleteModal(form as Form)}
                                                            >
                                                                Delete Permanently
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="border border-dashed rounded-xl">
                                        <EmptyState
                                            icon={Trash2}
                                            title="Trash is empty"
                                            description="No deleted forms found. Forms you delete will appear here for 30 days."
                                        />
                                    </div>
                                )}
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
            </AuthenticatedLayout>

            {/* Regular Deletion Confirmation */}
            <AlertDialog open={confirmingDeletion} onOpenChange={setConfirmingDeletion}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                                <Trash2 className="h-5 w-5" />
                            </div>
                            <AlertDialogTitle>Move to Trash?</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription>
                            Are you sure you want to delete <span className="font-semibold text-gray-900 group-hover:text-primary transition-colors">{selectedForm?.name}</span>?
                            This will move the form to the trash where it can still be restored for 30 days.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setSelectedForm(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            Delete Form
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Permanent Deletion Confirmation */}
            <AlertDialog open={confirmingPermanentDeletion} onOpenChange={setConfirmingPermanentDeletion}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <AlertDialogTitle>Delete Permanently?</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription>
                            This action CANNOT be undone. This will permanently delete
                            <span className="font-semibold text-gray-900"> {selectedForm?.name}</span> and all associated submission data.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setSelectedForm(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handlePermanentDelete}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            Permanently Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
