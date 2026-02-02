import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageProps, Session } from '@/types';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import LinkedAccountsForm from './Partials/LinkedAccountsForm';
import LogoutOtherBrowserSessionsForm from './Partials/LogoutOtherBrowserSessionsForm';
import { Card, CardContent } from '@/Components/ui/card';
import { Separator } from '@/Components/ui/separator';
import { User, ShieldCheck, UserMinus, Link2 } from 'lucide-react';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/Components/ui/tabs"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select"
import { useState } from 'react';

export default function Edit({
    auth,
    mustVerifyEmail,
    status,
    sessions,
}: PageProps<{ mustVerifyEmail: boolean; status?: string; sessions: Session[] }>) {
    const [activeTab, setActiveTab] = useState("general");

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Account Settings</h2>}
        >
            <Head title="Account Settings" />

            <div className="py-10 max-w-7xl mx-auto sm:px-6 lg:px-8">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <div className="flex flex-col md:flex-row gap-8">
                        {/* Sidebar / Tabs List */}
                        <aside className="md:w-64 flex-shrink-0">
                            <div className="sticky top-8 space-y-4">
                                <h3 className="font-semibold text-lg text-gray-900 px-1 hidden md:block">Settings</h3>

                                {/* Mobile Dropdown Navigation */}
                                <div className="block md:hidden w-full">
                                    <Select value={activeTab} onValueChange={setActiveTab}>
                                        <SelectTrigger className="w-full bg-white">
                                            <SelectValue placeholder="Select setting" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="general">
                                                <div className="flex items-center">
                                                    <User className="h-4 w-4 mr-2" /> General
                                                </div>
                                            </SelectItem>
                                            <SelectItem value="security">
                                                <div className="flex items-center">
                                                    <ShieldCheck className="h-4 w-4 mr-2" /> Security
                                                </div>
                                            </SelectItem>
                                            <SelectItem value="integrations">
                                                <div className="flex items-center">
                                                    <Link2 className="h-4 w-4 mr-2" /> Connected Accounts
                                                </div>
                                            </SelectItem>
                                            <SelectItem value="danger" className="text-red-600 focus:text-red-600">
                                                <div className="flex items-center">
                                                    <UserMinus className="h-4 w-4 mr-2" /> Danger Zone
                                                </div>
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Desktop Tabs Navigation */}
                                <TabsList className="hidden md:flex flex-col h-auto bg-transparent p-0 space-y-1 w-full items-stretch">
                                    <TabsTrigger
                                        value="general"
                                        className="justify-start px-4 py-2.5 h-auto text-sm font-medium rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100/50 transition-all text-left"
                                    >
                                        <User className="h-4 w-4 mr-2" />
                                        General
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="security"
                                        className="justify-start px-4 py-2.5 h-auto text-sm font-medium rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100/50 transition-all text-left"
                                    >
                                        <ShieldCheck className="h-4 w-4 mr-2" />
                                        Security
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="integrations"
                                        className="justify-start px-4 py-2.5 h-auto text-sm font-medium rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100/50 transition-all text-left"
                                    >
                                        <Link2 className="h-4 w-4 mr-2" />
                                        Connected Accounts
                                    </TabsTrigger>
                                    <Separator className="my-2 opacity-50" />
                                    <TabsTrigger
                                        value="danger"
                                        className="justify-start px-4 py-2.5 h-auto text-sm font-medium rounded-lg data-[state=active]:bg-red-50 data-[state=active]:text-red-700 data-[state=active]:shadow-none text-red-600 hover:text-red-700 hover:bg-red-50/50 transition-all text-left"
                                    >
                                        <UserMinus className="h-4 w-4 mr-2" />
                                        Danger Zone
                                    </TabsTrigger>
                                </TabsList>
                            </div>
                        </aside>

                        {/* Content Area */}
                        <div className="flex-1 space-y-6 max-w-3xl">

                            {/* General Tab */}
                            <TabsContent value="general" className="mt-0 space-y-6 focus-visible:outline-none data-[state=active]:animate-in data-[state=active]:fade-in-50 data-[state=active]:slide-in-from-bottom-2 duration-500">
                                <div>
                                    <h3 className="text-lg font-medium text-gray-900">Personal Information</h3>
                                    <p className="text-sm text-muted-foreground">Update your name and email address.</p>
                                </div>
                                <Separator />
                                <Card className="border shadow-none">
                                    <CardContent className="p-4 sm:p-6">
                                        <UpdateProfileInformationForm
                                            mustVerifyEmail={mustVerifyEmail}
                                            status={status}
                                            className="max-w-xl"
                                        />
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            {/* Security Tab */}
                            <TabsContent value="security" className="mt-0 space-y-6 focus-visible:outline-none data-[state=active]:animate-in data-[state=active]:fade-in-50 data-[state=active]:slide-in-from-bottom-2 duration-500">
                                <div>
                                    <h3 className="text-lg font-medium text-gray-900">Security</h3>
                                    <p className="text-sm text-muted-foreground">Manage your password and security settings.</p>
                                </div>
                                <Separator />
                                <Card className="border shadow-none">
                                    <CardContent className="p-4 sm:p-6">
                                        <UpdatePasswordForm className="max-w-xl" />
                                    </CardContent>
                                </Card>

                                <Card className="border shadow-none">
                                    <CardContent className="p-4 sm:p-6">
                                        <LogoutOtherBrowserSessionsForm sessions={sessions} className="max-w-xl" />
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            {/* Integrations Tab */}
                            <TabsContent value="integrations" className="mt-0 space-y-6 focus-visible:outline-none data-[state=active]:animate-in data-[state=active]:fade-in-50 data-[state=active]:slide-in-from-bottom-2 duration-500">
                                <div>
                                    <h3 className="text-lg font-medium text-gray-900">Connected Accounts</h3>
                                    <p className="text-sm text-muted-foreground">Manage your linked social accounts.</p>
                                </div>
                                <Separator />
                                <Card className="border shadow-none">
                                    <CardContent className="p-4 sm:p-6">
                                        <LinkedAccountsForm className="max-w-xl" />
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            {/* Danger Zone Tab */}
                            <TabsContent value="danger" className="mt-0 space-y-6 focus-visible:outline-none data-[state=active]:animate-in data-[state=active]:fade-in-50 data-[state=active]:slide-in-from-bottom-2 duration-500">
                                <div>
                                    <h3 className="text-lg font-medium text-red-600">Danger Zone</h3>
                                    <p className="text-sm text-muted-foreground">Irreversible actions for your account.</p>
                                </div>
                                <Separator />
                                <Card className="border-red-100 shadow-none bg-red-50/10">
                                    <CardContent className="p-4 sm:p-6">
                                        <DeleteUserForm className="max-w-xl" />
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        </div>
                    </div>
                </Tabs>
            </div>
        </AuthenticatedLayout>
    );
}
