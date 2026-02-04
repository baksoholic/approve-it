import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { Card, CardContent } from '@/Components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';
import { Info, ExternalLink, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Button } from '@/Components/ui/button';

export default function GoogleDrive() {
    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">Google Drive Configuration</h2>
                    <Button variant="ghost" size="sm" className="h-8 gap-1 text-muted-foreground hover:bg-success/10 hover:text-success-text" asChild>
                        <Link href={route('admin.settings.index')}>
                            <ArrowLeft className="h-4 w-4" />
                            Back to Settings
                        </Link>
                    </Button>
                </div>
            }
        >
            <Head title="Google Drive Setup" />

            <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-8 animate-fade-in">

                <div className="prose prose-slate max-w-none">
                    <p className="text-lg text-gray-500">Step-by-step guide to connecting your Service Account for document storage.</p>
                </div>

                <Alert variant="default" className="bg-info/5 border-info/20 text-info-text shadow-sm">
                    <Info className="h-5 w-5 text-info-text" />
                    <div className="ml-2">
                        <AlertTitle className="text-info-text font-semibold">Prerequisites</AlertTitle>
                        <AlertDescription className="text-info-text/90 mt-1">
                            You need a Google Cloud Platform account with billing enabled (free tier is usually sufficient) and access to the Google Cloud Console.
                        </AlertDescription>
                    </div>
                </Alert>

                <div className="space-y-10 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">

                    <section className="relative pl-12 md:pl-0">
                        <div className="absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-slate-50 text-slate-500 shadow-sm ring-4 ring-white mt-0.5">
                            <span className="font-bold text-xs">1</span>
                        </div>
                        <div className="md:ml-12">
                            <h2 className="text-xl font-semibold mb-3">Create a Project</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        1. Go to the <a href="https://console.cloud.google.com/" target="_blank" className="text-primary hover:underline font-medium inline-flex items-center">Google Cloud Console <ExternalLink className="w-3 h-3 ml-1" /></a>.
                                    </p>
                                    <p>
                                        2. Click on the project dropdown at the top and select <strong>"New Project"</strong>.
                                    </p>
                                    <p>
                                        3. Give your project a name (e.g., "Document Approval System") and click <strong>Create</strong>.
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </section>

                    <section className="relative pl-12 md:pl-0">
                        <div className="absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-slate-50 text-slate-500 shadow-sm ring-4 ring-white mt-0.5">
                            <span className="font-bold text-xs">2</span>
                        </div>
                        <div className="md:ml-12">
                            <h2 className="text-xl font-semibold mb-3">Enable Google Drive API</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        1. In the sidebar, navigate to <strong>APIs & Services {'>'} Library</strong>.
                                    </p>
                                    <p>
                                        2. Search for <strong>"Google Drive API"</strong>.
                                    </p>
                                    <p>
                                        3. Click on the result and select <strong>Enable</strong>.
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </section>

                    <section className="relative pl-12 md:pl-0">
                        <div className="absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-slate-50 text-slate-500 shadow-sm ring-4 ring-white mt-0.5">
                            <span className="font-bold text-xs">3</span>
                        </div>
                        <div className="md:ml-12">
                            <h2 className="text-xl font-semibold mb-3">Configure OAuth Consent Screen</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        1. Go to <strong>APIs & Services {'>'} OAuth consent screen</strong>.
                                    </p>
                                    <p>
                                        2. Select <strong>External</strong> and click <strong>Create</strong>.
                                    </p>
                                    <p>
                                        3. Fill in the required fields:
                                    </p>
                                    <ul className="list-disc list-inside space-y-1 ml-4">
                                        <li><strong>App name</strong>: e.g., "Document Storage"</li>
                                        <li><strong>User support email</strong>: Your email</li>
                                        <li><strong>Developer contact</strong>: Your email</li>
                                    </ul>
                                    <p>
                                        4. Click <strong>Save and Continue</strong> through the Scopes step.
                                    </p>
                                    <div className="bg-red-50 p-4 rounded-md border border-red-200 mt-4">
                                        <h4 className="font-semibold mb-2 flex items-center gap-2 text-red-700">
                                            <ShieldAlert className="w-4 h-4" /> CRITICAL: Add Test Users
                                        </h4>
                                        <p className="text-sm text-red-900 mb-2">
                                            Without this step, you'll get <strong>"Access blocked: This app has not completed the Google verification process"</strong> error!
                                        </p>
                                        <ul className="list-disc list-inside space-y-1 ml-1 text-sm text-red-900">
                                            <li>In the <strong>Test users</strong> section, click <strong>+ ADD USERS</strong></li>
                                            <li>Enter the <strong>Google email</strong> you'll use to authorize the app</li>
                                            <li>Click <strong>Save</strong></li>
                                        </ul>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </section>

                    <section className="relative pl-12 md:pl-0">
                        <div className="absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-slate-50 text-slate-500 shadow-sm ring-4 ring-white mt-0.5">
                            <span className="font-bold text-xs">4</span>
                        </div>
                        <div className="md:ml-12">
                            <h2 className="text-xl font-semibold mb-3">Create OAuth Credentials</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        1. Go to <strong>APIs & Services {'>'} Credentials</strong>.
                                    </p>
                                    <p>
                                        2. Click <strong>+ CREATE CREDENTIALS</strong> and select <strong>OAuth client ID</strong>.
                                    </p>
                                    <p>
                                        3. Application type: <strong>Web application</strong>.
                                    </p>
                                    <p>
                                        4. Name: "Laravel App" (or any name you prefer).
                                    </p>
                                    <p>
                                        5. Under <strong>Authorized redirect URIs</strong>, add:
                                    </p>
                                    <div className="bg-slate-800 p-3 rounded font-mono text-xs text-green-400">
                                        https://developers.google.com/oauthplayground
                                    </div>
                                    <p className="text-slate-500 italic text-xs">
                                        We'll use OAuth Playground to generate the refresh token.
                                    </p>
                                    <p>
                                        6. Click <strong>Create</strong>.
                                    </p>
                                    <p>
                                        7. Copy the <strong>Client ID</strong> and <strong>Client Secret</strong> that appear.
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </section>

                    <section className="relative pl-12 md:pl-0">
                        <div className="absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-slate-50 text-slate-500 shadow-sm ring-4 ring-white mt-0.5">
                            <span className="font-bold text-xs">5</span>
                        </div>
                        <div className="md:ml-12">
                            <h2 className="text-xl font-semibold mb-3">Generate Refresh Token</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        1. Go to <a href="https://developers.google.com/oauthplayground" target="_blank" className="text-primary hover:underline font-medium inline-flex items-center">Google OAuth 2.0 Playground <ExternalLink className="w-3 h-3 ml-1" /></a>.
                                    </p>
                                    <p>
                                        2. Click the <strong>Gear icon ⚙️</strong> (Settings) in the top right.
                                    </p>
                                    <p>
                                        3. Check <strong>"Use your own OAuth credentials"</strong>.
                                    </p>
                                    <p>
                                        4. Paste your <strong>Client ID</strong> and <strong>Client Secret</strong> from step 4.
                                    </p>
                                    <p>
                                        5. Close settings. In "Select & authorize APIs", search for <strong>Drive API v3</strong>.
                                    </p>
                                    <p>
                                        6. Check the scope: <code className="bg-slate-100 px-2 py-0.5 rounded text-xs">https://www.googleapis.com/auth/drive</code>
                                    </p>
                                    <p>
                                        7. Click <strong>Authorize APIs</strong>.
                                    </p>
                                    <p>
                                        8. Login with the <strong>Google Account you added as Test User</strong> in step 3.
                                    </p>
                                    <p>
                                        9. Click <strong>Allow</strong> to grant permissions.
                                    </p>
                                    <p>
                                        10. Click <strong>Exchange authorization code for tokens</strong>.
                                    </p>
                                    <p>
                                        11. Copy the <strong>Refresh Token</strong> (starts with <code>1//...</code>).
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </section>

                    <section className="relative pl-12 md:pl-0">
                        <div className="absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-slate-50 text-slate-500 shadow-sm ring-4 ring-white mt-0.5">
                            <span className="font-bold text-xs">6</span>
                        </div>
                        <div className="md:ml-12">
                            <h2 className="text-xl font-semibold mb-3">Get Folder ID (Optional)</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        If you want files to be uploaded to a specific folder:
                                    </p>
                                    <ul className="list-decimal list-inside space-y-2 ml-2 marker:text-slate-400">
                                        <li>Go to <a href="https://drive.google.com" target="_blank" className="text-primary hover:underline">Google Drive</a>.</li>
                                        <li>Create a new folder (or select an existing one).</li>
                                        <li>Open the folder.</li>
                                        <li>
                                            Copy the <strong>Folder ID</strong> from the URL.
                                            <div className="mt-2 bg-white p-2.5 rounded border border-slate-200 text-xs font-mono text-slate-500 flex items-center gap-2">
                                                <span className="opacity-50">drive.google.com/drive/folders/</span>
                                                <span className="bg-yellow-100 text-yellow-800 px-1 rounded ring-1 ring-yellow-200 font-bold">1B2M2Y8y...</span>
                                            </div>
                                        </li>
                                    </ul>
                                    <p className="text-slate-500 italic text-xs mt-4">
                                        Note: If you skip this, files will be uploaded to your Drive root directory.
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </section>

                </div>

                <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur border-t border-slate-200 md:relative md:bg-transparent md:border-0 md:p-0 flex justify-end mt-12 pb-12">
                    <Button size="lg" className="bg-primary hover:bg-primary/90 rounded-full shadow-lg shadow-primary/20 w-full md:w-auto" asChild>
                        <Link href={route('admin.settings.index')}>
                            <CheckCircle2 className="w-5 h-5 mr-2" />
                            I have my credentials
                        </Link>
                    </Button>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
