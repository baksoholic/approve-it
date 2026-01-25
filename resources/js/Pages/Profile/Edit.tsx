import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageProps } from '@/types';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { Card, CardContent } from '@/Components/ui/card';
import { Separator } from '@/Components/ui/separator';
import { User, ShieldCheck, UserMinus } from 'lucide-react';

export default function Edit({
    auth,
    mustVerifyEmail,
    status,
}: PageProps<{ mustVerifyEmail: boolean; status?: string }>) {
    return (
        <AuthenticatedLayout header={false}>
            <Head title="Profile" />

            <div className="py-12 max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-8">
                {/* Profile Header */}
                <div className="flex flex-col gap-1 px-4 sm:px-0">
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Profile Settings</h1>
                    <p className="text-gray-500">Manage your account information, password, and security preferences.</p>
                </div>

                <div className="space-y-6">
                    {/* Profile Information Section */}
                    <Card className="border-none shadow-sm bg-white overflow-hidden">
                        <div className="p-6 md:p-8 flex items-start gap-4 bg-gray-50/50 border-b">
                            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                                <User className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900">Personal Information</h2>
                                <p className="text-sm text-gray-500 mt-1">Update your name and email address associated with your account.</p>
                            </div>
                        </div>
                        <CardContent className="p-6 md:p-8 bg-white">
                            <UpdateProfileInformationForm
                                mustVerifyEmail={mustVerifyEmail}
                                status={status}
                                className="max-w-2xl"
                            />
                        </CardContent>
                    </Card>

                    {/* Security Section */}
                    <Card className="border-none shadow-sm bg-white overflow-hidden">
                        <div className="p-6 md:p-8 flex items-start gap-4 bg-gray-50/50 border-b">
                            <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600 flex-shrink-0">
                                <ShieldCheck className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900">Security & Password</h2>
                                <p className="text-sm text-gray-500 mt-1">Ensure your account is using a strong, random password to stay secure.</p>
                            </div>
                        </div>
                        <CardContent className="p-6 md:p-8 bg-white">
                            <UpdatePasswordForm className="max-w-2xl" />
                        </CardContent>
                    </Card>

                    {/* Danger Zone Section */}
                    <Card className="border-2 border-red-50 shadow-sm bg-white overflow-hidden">
                        <div className="p-6 md:p-8 flex items-start gap-4 bg-red-50/50 border-b border-red-100">
                            <div className="h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600 flex-shrink-0">
                                <UserMinus className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-red-900">Danger Zone</h2>
                                <p className="text-sm text-red-700 mt-1">Permanently delete your account and all associated data. This action is irreversible.</p>
                            </div>
                        </div>
                        <CardContent className="p-6 md:p-8 bg-white">
                            <DeleteUserForm className="max-w-2xl" />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
