import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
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
import { PageProps } from '@/types';
import { MoreHorizontal } from 'lucide-react';

interface Form {
    id: number;
    name: string;
    description: string;
    submissions_count: number;
    deleted_at?: string;
}

export default function Index({ auth, forms, trashedForms }: PageProps<{ forms: Form[], trashedForms: Form[] }>) {
    const { flash } = usePage().props as any;

    return (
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
                                className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-black data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 data-[state=active]:text-black transition-none"
                            >
                                Forms
                            </TabsTrigger>
                            <TabsTrigger
                                value="trash"
                                className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-black data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 data-[state=active]:text-black transition-none"
                            >
                                Trash
                            </TabsTrigger>
                        </TabsList>

                        <div className="flex items-center mb-1">
                            <Button asChild>
                                <Link href={route('admin.forms.create')}>
                                    Create Form
                                </Link>
                            </Button>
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
                                                <h3 className="font-semibold text-gray-900 text-sm sm:text-base truncate pr-4 group-hover:text-indigo-600 transition-colors">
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
                                                    className="bg-green-50 text-green-700 hover:bg-green-100 border-0 font-normal hidden sm:inline-flex"
                                                >
                                                    Active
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
                                                        <DropdownMenuItem asChild>
                                                            <Link href={route('admin.forms.edit', form.id)} className="w-full cursor-pointer">
                                                                Edit Form
                                                            </Link>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem asChild>
                                                            <Link href={route('admin.forms.edit', form.id)} className="w-full cursor-pointer">
                                                                View Submissions
                                                            </Link>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem asChild className="text-red-600 focus:text-red-600 focus:bg-red-50">
                                                            <Link
                                                                href={route('admin.forms.destroy', form.id)}
                                                                method="delete"
                                                                as="button"
                                                                className="w-full cursor-pointer"
                                                            >
                                                                Delete
                                                            </Link>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-12 text-center text-gray-500">
                                    <p className="mb-2">No forms created yet.</p>
                                    <Button variant="link" asChild className="text-black">
                                        <Link href={route('admin.forms.create')}>
                                            Create your first form
                                        </Link>
                                    </Button>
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
                                                        <DropdownMenuItem asChild className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer">
                                                            <Link
                                                                href={route('admin.forms.force-delete', form.id)}
                                                                method="delete"
                                                                as="button"
                                                                className="w-full"
                                                            >
                                                                Delete Permanently
                                                            </Link>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-12 text-center text-gray-500">
                                    <p>Trash is empty.</p>
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </AuthenticatedLayout>
    );
}
