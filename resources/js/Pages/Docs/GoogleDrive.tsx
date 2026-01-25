import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { Card, CardContent } from '@/Components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';
import { Info, ExternalLink, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Button } from '@/Components/ui/button';

export default function GoogleDrive() {
    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Documentation</h2>}
        >
            <Head title="Google Drive Setup" />

            <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-8 animate-fade-in">

                <div className="mb-8 border-b pb-6">
                    <div className="flex items-center justify-between mb-2">
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Google Drive Configuration</h1>
                        <Button variant="ghost" size="sm" className="h-8 gap-1 pl-2 pr-3 text-muted-foreground hover:text-foreground" asChild>
                            <Link href={route('admin.settings.index')}>
                                <ArrowLeft className="h-4 w-4" />
                                Back to Settings
                            </Link>
                        </Button>
                    </div>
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
                            <h2 className="text-xl font-semibold mb-3">Create Service Account</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        1. Go to <strong>APIs & Services {'>'} Credentials</strong>.
                                    </p>
                                    <p>
                                        2. Click <strong>+ CREATE CREDENTIALS</strong> and select <strong>Service Account</strong>.
                                    </p>
                                    <p>
                                        3. Fill in the details (e.g., Name: "drive-uploader") and click <strong>Create and Continue</strong>.
                                    </p>
                                    <p>
                                        4. (Optional) Grant this service account the role <strong>Editor</strong> or <strong>Owner</strong> so it has permissions. Click <strong>Done</strong>.
                                    </p>
                                    <div className="bg-amber-50 p-4 rounded-md border border-amber-100 mt-4 text-amber-900">
                                        <h4 className="font-semibold mb-2 flex items-center gap-2 text-amber-700">
                                            <ShieldAlert className="w-4 h-4" /> Important: Generate Keys
                                        </h4>
                                        <ul className="list-disc list-inside space-y-1 ml-1 text-sm">
                                            <li>Click on the newly created Service Account email (e.g., <code>drive-uploader@project-id.iam.gserviceaccount.com</code>).</li>
                                            <li>Go to the <strong>Keys</strong> tab.</li>
                                            <li>Click <strong>ADD KEY {'>'} Create new key</strong>.</li>
                                            <li>Select <strong>JSON</strong> and click <strong>Create</strong>.</li>
                                            <li>A JSON file will be downloaded to your computer.</li>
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
                            <h2 className="text-xl font-semibold mb-3">Get Credentials</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-6 text-sm text-gray-600 bg-slate-50/30">
                                    <p>Open the downloaded JSON file with a text editor. You will need these values for the Settings page:</p>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="bg-[#1e1e1e] text-slate-300 p-4 rounded-lg font-mono text-xs overflow-x-auto shadow-inner border border-slate-800">
                                            <div className="mb-2 text-slate-500 uppercase tracking-wider text-[10px]">JSON Key File</div>
                                            <div>{"{"}</div>
                                            <div className="pl-4">"type": "service_account",</div>
                                            <div className="pl-4">"project_id": "...",</div>
                                            <div className="pl-4 text-amber-300">"private_key_id": "...",</div>
                                            <div className="pl-4 text-green-400">"private_key": "-----BEGIN PRIVATE KEY...",</div>
                                            <div className="pl-4 text-blue-400">"client_email": "...",</div>
                                            <div className="pl-4 text-purple-400">"client_id": "...",</div>
                                            <div>...</div>
                                            <div>{"}"}</div>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="p-3 bg-white rounded border border-slate-200 shadow-sm">
                                                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Client ID</span>
                                                <code className="text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">client_id</code>
                                            </div>
                                            <div className="p-3 bg-white rounded border border-slate-200 shadow-sm">
                                                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Client Secret / Private Key</span>
                                                <code className="text-green-600 bg-green-50 px-1.5 py-0.5 rounded">private_key</code>
                                                <div className="text-[10px] text-slate-500 mt-1.5 leading-tight">Copy the entire string including <code>-----BEGIN...</code></div>
                                            </div>
                                            <div className="p-3 bg-white rounded border border-slate-200 shadow-sm">
                                                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Client Email</span>
                                                <code className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">client_email</code>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </section>

                    <section className="relative pl-12 md:pl-0">
                        <div className="absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-slate-50 text-slate-500 shadow-sm ring-4 ring-white mt-0.5">
                            <span className="font-bold text-xs">5</span>
                        </div>
                        <div className="md:ml-12">
                            <h2 className="text-xl font-semibold mb-3">Share Folder Access</h2>
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="pt-6 space-y-4 text-sm text-gray-600 bg-slate-50/30">
                                    <p>
                                        To let the application upload files to a specific folder in your Google Drive:
                                    </p>
                                    <ul className="list-decimal list-inside space-y-2 ml-2 marker:text-slate-400">
                                        <li>Go to Google Drive and create a new folder (or select an existing one).</li>
                                        <li>Right-click the folder and select <strong>Share</strong>.</li>
                                        <li>Paste the <strong>Service Account Email</strong> (<code>client_email</code> from JSON) into the People field.</li>
                                        <li>Make sure the role is set to <strong>Editor</strong>.</li>
                                        <li>Click <strong>Send</strong>.</li>
                                        <li>
                                            Copy the <strong>Folder ID</strong> from the URL.
                                            <div className="mt-2 bg-white p-2.5 rounded border border-slate-200 text-xs font-mono text-slate-500 flex items-center gap-2">
                                                <span className="opacity-50">drive.google.com/drive/folders/</span>
                                                <span className="bg-yellow-100 text-yellow-800 px-1 rounded ring-1 ring-yellow-200 font-bold">1B2M2Y8y...</span>
                                            </div>
                                        </li>
                                    </ul>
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
