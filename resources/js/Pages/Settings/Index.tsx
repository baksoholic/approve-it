import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react'; // Add Link
import { FormEventHandler } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/Components/ui/card';
import { HardDrive, Save, Info, ExternalLink, Loader2, Image as ImageIcon, Layout } from 'lucide-react';
import { Separator } from '@/Components/ui/separator';
import { Textarea } from '@/Components/ui/textarea';

interface Props {
    auth: any;
    settings: {
        google_client_id: string;
        google_client_secret: string;
        google_refresh_token: string;
        google_folder_id: string;
        login_text: string;
        login_background_image: string | null;
    };
}

export default function Settings({ auth, settings }: Props) {
    // Separate form for Google Drive settings
    const googleForm = useForm({
        google_client_id: settings.google_client_id,
        google_client_secret: settings.google_client_secret,
        google_refresh_token: settings.google_refresh_token,
        google_folder_id: settings.google_folder_id,
    });

    // Separate form for Login Customization
    const loginForm = useForm({
        login_text: settings.login_text,
        login_background_image: null as File | null,
    });

    const submitGoogle: FormEventHandler = (e) => {
        e.preventDefault();
        googleForm.post(route('admin.settings.update'), {
            preserveScroll: true,
        });
    };

    const submitLogin: FormEventHandler = (e) => {
        e.preventDefault();
        loginForm.post(route('admin.settings.update'), {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const isGoogleDirty =
        googleForm.data.google_client_id !== settings.google_client_id ||
        googleForm.data.google_client_secret !== settings.google_client_secret ||
        googleForm.data.google_refresh_token !== settings.google_refresh_token ||
        googleForm.data.google_folder_id !== settings.google_folder_id;

    const isLoginDirty =
        loginForm.data.login_text !== settings.login_text ||
        loginForm.data.login_background_image !== null;

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Settings</h2>}
            showSidebar={true}
        >
            <Head title="Settings" />

            <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-8">

                {/* Page Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">System Settings</h1>
                        <p className="text-gray-500">Configure global application settings and integrations.</p>
                    </div>
                </div>

                <Separator />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column: Google Drive Settings */}
                    <div className="space-y-6">
                        <form onSubmit={submitGoogle}>
                            <Card className="border-gray-200">
                                <CardHeader>
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 bg-info/10 text-info-text rounded-lg">
                                            <HardDrive className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <CardTitle>Google Drive Storage</CardTitle>
                                            <CardDescription>
                                                Credentials for document storage.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="bg-info/5 p-4 rounded-md border border-info/10 flex gap-3 text-sm text-foreground items-start">
                                        <Info className="w-4 h-4 mt-0.5 shrink-0 text-info-text" />
                                        <div>
                                            Need help?
                                            <Link href={route('admin.docs.google-drive')} target="_blank" className="ml-1 text-info-text font-medium hover:underline inline-flex items-center">
                                                Read Manual <ExternalLink className="w-3 h-3 ml-1" />
                                            </Link>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="google_client_id">Client ID</Label>
                                        <Input
                                            id="google_client_id"
                                            value={googleForm.data.google_client_id}
                                            onChange={(e) => googleForm.setData('google_client_id', e.target.value)}
                                            placeholder="123456...-abc..."
                                            className="font-mono text-sm"
                                        />
                                        {googleForm.errors.google_client_id && <p className="text-sm text-red-500">{googleForm.errors.google_client_id}</p>}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="google_client_secret">Client Secret</Label>
                                        <Input
                                            id="google_client_secret"
                                            type="password"
                                            value={googleForm.data.google_client_secret}
                                            onChange={(e) => googleForm.setData('google_client_secret', e.target.value)}
                                            placeholder="••••••••••••••••••••"
                                            className="font-mono text-sm"
                                        />
                                        {googleForm.errors.google_client_secret && <p className="text-sm text-red-500">{googleForm.errors.google_client_secret}</p>}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="google_refresh_token">Refresh Token</Label>
                                        <Input
                                            id="google_refresh_token"
                                            type="password"
                                            value={googleForm.data.google_refresh_token}
                                            onChange={(e) => googleForm.setData('google_refresh_token', e.target.value)}
                                            placeholder="1//0g..."
                                            className="font-mono text-sm"
                                        />
                                        {googleForm.errors.google_refresh_token && <p className="text-sm text-red-500">{googleForm.errors.google_refresh_token}</p>}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="google_folder_id">Folder ID (Optional)</Label>
                                        <Input
                                            id="google_folder_id"
                                            value={googleForm.data.google_folder_id}
                                            onChange={(e) => googleForm.setData('google_folder_id', e.target.value)}
                                            placeholder="1aBcDeFg..."
                                            className="font-mono text-sm"
                                        />
                                        {googleForm.errors.google_folder_id && <p className="text-sm text-red-500">{googleForm.errors.google_folder_id}</p>}
                                    </div>
                                </CardContent>
                                <CardFooter className="flex justify-between border-t bg-gray-50/50 p-6">
                                    <div className="text-sm text-gray-500">
                                        {googleForm.recentlySuccessful && <span className="text-green-600">Saved!</span>}
                                    </div>
                                    <Button disabled={googleForm.processing || !isGoogleDirty}>
                                        <Save className="w-4 h-4 mr-2" /> Save Credentials
                                    </Button>
                                </CardFooter>
                            </Card>
                        </form>
                    </div>

                    {/* Right Column: Login Customization */}
                    <div className="space-y-6">
                        <form onSubmit={submitLogin}>
                            <Card className="border-gray-200">
                                <CardHeader>
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 bg-primary/10 text-primary rounded-lg">
                                            <Layout className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <CardTitle>Login Page Customization</CardTitle>
                                            <CardDescription>
                                                Customize the branding and text on the login page.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="login_text">Login Description Text</Label>
                                        <Textarea
                                            id="login_text"
                                            value={loginForm.data.login_text}
                                            onChange={(e) => loginForm.setData('login_text', e.target.value)}
                                            placeholder="Streamline your document workflows..."
                                            className="min-h-[100px] leading-relaxed"
                                        />
                                        {loginForm.errors.login_text && <p className="text-sm text-red-500">{loginForm.errors.login_text}</p>}
                                    </div>

                                    <div className="space-y-4">
                                        <Label>Branding Background Image</Label>

                                        {/* Current / Preview Image */}
                                        <div className="relative aspect-video rounded-lg overflow-hidden border bg-slate-100 flex items-center justify-center group">
                                            {settings.login_background_image ? (
                                                <img
                                                    src={settings.login_background_image}
                                                    alt="Current login background"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="text-center p-4">
                                                    <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                                    <p className="text-xs text-slate-500 font-medium">No custom background set</p>
                                                    <p className="text-[10px] text-slate-400">Default brand green will be used</p>
                                                </div>
                                            )}

                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <Label htmlFor="login_background_image" className="cursor-pointer bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-100 transition-colors">
                                                    {settings.login_background_image ? 'Change Image' : 'Upload Image'}
                                                </Label>
                                            </div>
                                        </div>

                                        <Input
                                            id="login_background_image"
                                            type="file"
                                            className="hidden"
                                            onChange={(e) => loginForm.setData('login_background_image', e.target.files ? e.target.files[0] : null)}
                                            accept="image/*"
                                        />

                                        {loginForm.data.login_background_image && (
                                            <p className="text-sm text-primary font-medium flex items-center gap-1">
                                                <ImageIcon className="w-3 h-3" /> New file selected: {loginForm.data.login_background_image.name}
                                            </p>
                                        )}

                                        <p className="text-xs text-gray-500">
                                            Recommended size: 1920x1080px. Max 2MB (JPG, PNG).
                                        </p>
                                        {loginForm.errors.login_background_image && <p className="text-sm text-red-500">{loginForm.errors.login_background_image}</p>}
                                    </div>
                                </CardContent>
                                <CardFooter className="flex justify-between border-t bg-gray-50/50 p-6">
                                    <div className="text-sm text-gray-500">
                                        {loginForm.recentlySuccessful && <span className="text-green-600">Saved!</span>}
                                    </div>
                                    <Button disabled={loginForm.processing || !isLoginDirty}>
                                        <Save className="w-4 h-4 mr-2" /> Save Login Customization
                                    </Button>
                                </CardFooter>
                            </Card>
                        </form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
