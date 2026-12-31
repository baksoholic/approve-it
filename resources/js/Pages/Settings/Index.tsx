import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link, router } from '@inertiajs/react'; // Add Link, router
import { FormEventHandler, useState } from 'react';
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
import { HardDrive, Save, Info, ExternalLink, Loader2, Image as ImageIcon, Layout, Trash2, Mail, Send } from 'lucide-react';
import { Separator } from '@/Components/ui/separator';
import { Textarea } from '@/Components/ui/textarea';
import { Switch } from '@/Components/ui/switch';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import { toast } from 'sonner';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/Components/ui/alert-dialog';

interface BrandingAsset {
    id: number;
    description: string | null;
    image_url: string;
}

interface Props {
    auth: any;
    settings: {
        google_client_id: string;
        google_client_secret: string;
        google_refresh_token: string;
        google_folder_id: string;
        login_text: string;
        smtp_enabled: boolean;
        smtp_host: string;
        smtp_port: number;
        smtp_username: string;
        smtp_password: string;
        smtp_encryption: string;
        smtp_from_address: string;
        smtp_from_name: string;
        smtp_reply_to: string;
        smtp_footer_text: string;
        smtp_notify_approvers: boolean;
        smtp_notify_submitter_final: boolean;
    };
    brandingAssets: BrandingAsset[];
}

export default function Settings({ auth, settings, brandingAssets }: Props) {
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [testEmail, setTestEmail] = useState<string>(auth?.user?.email || '');
    const [sendingTest, setSendingTest] = useState(false);

    // Separate form for Google Drive settings
    const googleForm = useForm({
        google_client_id: settings.google_client_id,
        google_client_secret: settings.google_client_secret,
        google_refresh_token: settings.google_refresh_token,
        google_folder_id: settings.google_folder_id,
    });

    // Separate form for Email SMTP settings
    const smtpForm = useForm({
        smtp_enabled: Boolean(settings.smtp_enabled),
        smtp_host: settings.smtp_host || '',
        smtp_port: Number(settings.smtp_port) || 587,
        smtp_username: settings.smtp_username || '',
        smtp_password: settings.smtp_password || '',
        smtp_encryption: settings.smtp_encryption || 'tls',
        smtp_from_address: settings.smtp_from_address || '',
        smtp_from_name: settings.smtp_from_name || 'ApproveIt',
        smtp_reply_to: settings.smtp_reply_to || '',
        smtp_footer_text: settings.smtp_footer_text || 'Yayasan Pendidikan Islam Tunas Harapan Ilahi — Sistem Persetujuan Dokumen Digital',
        smtp_notify_approvers: Boolean(settings.smtp_notify_approvers),
        smtp_notify_submitter_final: Boolean(settings.smtp_notify_submitter_final),
    });

    // Separate form for Login Text
    const loginForm = useForm({
        login_text: settings.login_text,
    });

    // Asset Form
    const assetForm = useForm({
        description: '',
        image: null as File | null,
    });

    const submitGoogle: FormEventHandler = (e) => {
        e.preventDefault();
        googleForm.post(route('admin.settings.update'), {
            preserveScroll: true,
        });
    };

    const submitSmtp: FormEventHandler = (e) => {
        e.preventDefault();
        smtpForm.post(route('admin.settings.update'), {
            preserveScroll: true,
        });
    };

    const handleTestSmtp = () => {
        if (!testEmail.trim()) {
            toast.error('Masukkan alamat email tujuan uji coba.');
            return;
        }
        setSendingTest(true);
        router.post(
            route('admin.settings.test-smtp'),
            {
                test_email: testEmail.trim(),
                smtp_host: smtpForm.data.smtp_host,
                smtp_port: smtpForm.data.smtp_port,
                smtp_username: smtpForm.data.smtp_username,
                smtp_password: smtpForm.data.smtp_password,
                smtp_encryption: smtpForm.data.smtp_encryption,
                smtp_from_address: smtpForm.data.smtp_from_address,
                smtp_from_name: smtpForm.data.smtp_from_name,
                smtp_reply_to: smtpForm.data.smtp_reply_to,
                smtp_footer_text: smtpForm.data.smtp_footer_text,
            },
            {
                preserveScroll: true,
                onFinish: () => setSendingTest(false),
            }
        );
    };

    const submitLogin: FormEventHandler = (e) => {
        e.preventDefault();
        loginForm.post(route('admin.settings.update'), {
            preserveScroll: true,
        });
    };

    const submitAsset: FormEventHandler = (e) => {
        e.preventDefault();
        assetForm.post(route('admin.settings.store-asset'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                assetForm.reset();
                setImagePreview(null);
            }
        });
    };

    const handleDeleteAsset = (id: number) => {
        if (confirm('Are you sure you want to delete this branding asset?')) {
            router.delete(route('admin.settings.destroy-asset', id), {
                preserveScroll: true,
            });
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            assetForm.setData('image', file);

            // Create preview URL
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const isGoogleDirty =
        googleForm.data.google_client_id !== settings.google_client_id ||
        googleForm.data.google_client_secret !== settings.google_client_secret ||
        googleForm.data.google_refresh_token !== settings.google_refresh_token ||
        googleForm.data.google_folder_id !== settings.google_folder_id;

    const isLoginDirty = loginForm.data.login_text !== settings.login_text;

    const isSmtpDirty =
        smtpForm.data.smtp_enabled !== Boolean(settings.smtp_enabled) ||
        smtpForm.data.smtp_host !== (settings.smtp_host || '') ||
        Number(smtpForm.data.smtp_port) !== (Number(settings.smtp_port) || 587) ||
        smtpForm.data.smtp_username !== (settings.smtp_username || '') ||
        smtpForm.data.smtp_password !== (settings.smtp_password || '') ||
        smtpForm.data.smtp_encryption !== (settings.smtp_encryption || 'tls') ||
        smtpForm.data.smtp_from_address !== (settings.smtp_from_address || '') ||
        smtpForm.data.smtp_from_name !== (settings.smtp_from_name || 'ApproveIt') ||
        smtpForm.data.smtp_reply_to !== (settings.smtp_reply_to || '') ||
        smtpForm.data.smtp_footer_text !== (settings.smtp_footer_text || 'Yayasan Pendidikan Islam Tunas Harapan Ilahi — Sistem Persetujuan Dokumen Digital') ||
        smtpForm.data.smtp_notify_approvers !== Boolean(settings.smtp_notify_approvers) ||
        smtpForm.data.smtp_notify_submitter_final !== Boolean(settings.smtp_notify_submitter_final);

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">System Settings</h2>}
            showSidebar={true}
        >
            <Head title="Settings" />

            <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-8">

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

                        {/* Email SMTP Configuration */}
                        <form onSubmit={submitSmtp}>
                            <Card className="border-gray-200">
                                <CardHeader>
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <div className="p-2 bg-primary/10 text-primary rounded-lg">
                                                <Mail className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <CardTitle>Email SMTP Notifications</CardTitle>
                                                <CardDescription>
                                                    Kirim notifikasi email ke approver dan pemohon (saat approved/rejected).
                                                </CardDescription>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <Label htmlFor="smtp_enabled" className="text-xs text-muted-foreground">
                                                {smtpForm.data.smtp_enabled ? 'Aktif' : 'Nonaktif'}
                                            </Label>
                                            <Switch
                                                id="smtp_enabled"
                                                checked={smtpForm.data.smtp_enabled}
                                                onCheckedChange={(checked) => smtpForm.setData('smtp_enabled', checked)}
                                            />
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-5">
                                    <div className="bg-emerald-50/70 p-3.5 rounded-lg border border-emerald-200/80 flex gap-2.5 text-xs text-emerald-900 items-start">
                                        <Info className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700" />
                                        <div className="space-y-1">
                                            <p className="font-semibold">Tips Masking Branding untuk SMTP Gmail:</p>
                                            <p className="leading-relaxed text-emerald-800">
                                                Gunakan <code className="bg-white px-1 py-0.5 rounded border">smtp.gmail.com</code> port <code className="bg-white px-1 py-0.5 rounded border">587</code> (TLS) dan <strong>Google App Password</strong> 16 digit.
                                                Gmail otomatis menjaga alamat pengirim tetap akun Gmail login kecuali sudah didaftarkan di fitur Gmail <em>Send mail as</em>, namun <strong>From Name</strong> (nama pengirim), <strong>Reply-To</strong>, serta header/footer branding tetap tampil ke penerima.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="sm:col-span-2 space-y-2">
                                            <Label htmlFor="smtp_host">SMTP Host</Label>
                                            <Input
                                                id="smtp_host"
                                                value={smtpForm.data.smtp_host}
                                                onChange={(e) => smtpForm.setData('smtp_host', e.target.value)}
                                                placeholder="smtp.gmail.com"
                                                className="font-mono text-sm"
                                            />
                                            {smtpForm.errors.smtp_host && <p className="text-sm text-red-500">{smtpForm.errors.smtp_host}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="smtp_port">Port</Label>
                                            <Input
                                                id="smtp_port"
                                                type="number"
                                                value={smtpForm.data.smtp_port}
                                                onChange={(e) => smtpForm.setData('smtp_port', parseInt(e.target.value, 10) || 587)}
                                                placeholder="587"
                                                className="font-mono text-sm"
                                            />
                                            {smtpForm.errors.smtp_port && <p className="text-sm text-red-500">{smtpForm.errors.smtp_port}</p>}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="sm:col-span-2 space-y-2">
                                            <Label htmlFor="smtp_username">SMTP Username</Label>
                                            <Input
                                                id="smtp_username"
                                                value={smtpForm.data.smtp_username}
                                                onChange={(e) => smtpForm.setData('smtp_username', e.target.value)}
                                                placeholder="noreply@domain.com"
                                                className="font-mono text-sm"
                                            />
                                            {smtpForm.errors.smtp_username && <p className="text-sm text-red-500">{smtpForm.errors.smtp_username}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="smtp_encryption">Encryption</Label>
                                            <Select
                                                value={smtpForm.data.smtp_encryption}
                                                onValueChange={(val) => smtpForm.setData('smtp_encryption', val)}
                                            >
                                                <SelectTrigger id="smtp_encryption">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="tls">TLS (587)</SelectItem>
                                                    <SelectItem value="ssl">SSL (465)</SelectItem>
                                                    <SelectItem value="none">None (25)</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="smtp_password">SMTP Password / App Password</Label>
                                        <Input
                                            id="smtp_password"
                                            type="password"
                                            value={smtpForm.data.smtp_password}
                                            onChange={(e) => smtpForm.setData('smtp_password', e.target.value)}
                                            placeholder="••••••••••••••••••••"
                                            className="font-mono text-sm"
                                        />
                                        {smtpForm.errors.smtp_password && <p className="text-sm text-red-500">{smtpForm.errors.smtp_password}</p>}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="smtp_from_address">From Email Address</Label>
                                            <Input
                                                id="smtp_from_address"
                                                type="email"
                                                value={smtpForm.data.smtp_from_address}
                                                onChange={(e) => smtpForm.setData('smtp_from_address', e.target.value)}
                                                placeholder="akun.anda@gmail.com"
                                            />
                                            {smtpForm.errors.smtp_from_address && <p className="text-sm text-red-500">{smtpForm.errors.smtp_from_address}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="smtp_from_name">From Name (Nama Branding)</Label>
                                            <Input
                                                id="smtp_from_name"
                                                value={smtpForm.data.smtp_from_name}
                                                onChange={(e) => smtpForm.setData('smtp_from_name', e.target.value)}
                                                placeholder="Approval THI"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="smtp_reply_to">Reply-To Email (Opsional)</Label>
                                            <Input
                                                id="smtp_reply_to"
                                                type="email"
                                                value={smtpForm.data.smtp_reply_to}
                                                onChange={(e) => smtpForm.setData('smtp_reply_to', e.target.value)}
                                                placeholder="admin@thi.web.id"
                                            />
                                            {smtpForm.errors.smtp_reply_to && <p className="text-sm text-red-500">{smtpForm.errors.smtp_reply_to}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="smtp_footer_text">Teks Footer Email</Label>
                                            <Input
                                                id="smtp_footer_text"
                                                value={smtpForm.data.smtp_footer_text}
                                                onChange={(e) => smtpForm.setData('smtp_footer_text', e.target.value)}
                                                placeholder="Yayasan Pendidikan Islam Tunas Harapan Ilahi"
                                            />
                                            {smtpForm.errors.smtp_footer_text && <p className="text-sm text-red-500">{smtpForm.errors.smtp_footer_text}</p>}
                                        </div>
                                    </div>

                                    <Separator />

                                    {/* Notification Toggles */}
                                    <div className="space-y-3">
                                        <Label className="text-sm font-medium">Pemicu Notifikasi Email</Label>
                                        <div className="flex items-center justify-between rounded-lg border p-3 bg-slate-50/70">
                                            <div className="pr-4">
                                                <p className="text-sm font-medium text-slate-900">Notifikasi ke Approver</p>
                                                <p className="text-xs text-muted-foreground">
                                                    Kirim email ke approver saat pengajuan baru masuk atau gilirannya tiba.
                                                </p>
                                            </div>
                                            <Switch
                                                checked={smtpForm.data.smtp_notify_approvers}
                                                onCheckedChange={(checked) => smtpForm.setData('smtp_notify_approvers', checked)}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between rounded-lg border p-3 bg-slate-50/70">
                                            <div className="pr-4">
                                                <p className="text-sm font-medium text-slate-900">Notifikasi Status Akhir ke Pemohon</p>
                                                <p className="text-xs text-muted-foreground">
                                                    Kirim email ke pemohon saat status akhir pengajuan menjadi Approved atau Rejected.
                                                </p>
                                            </div>
                                            <Switch
                                                checked={smtpForm.data.smtp_notify_submitter_final}
                                                onCheckedChange={(checked) => smtpForm.setData('smtp_notify_submitter_final', checked)}
                                            />
                                        </div>
                                    </div>

                                    <Separator />

                                    {/* Test Connection */}
                                    <div className="space-y-2">
                                        <Label htmlFor="test_email">Uji Kirim Email SMTP</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                id="test_email"
                                                type="email"
                                                value={testEmail}
                                                onChange={(e) => setTestEmail(e.target.value)}
                                                placeholder="email.tujuan@domain.com"
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={handleTestSmtp}
                                                disabled={sendingTest || !smtpForm.data.smtp_host}
                                                className="shrink-0"
                                            >
                                                {sendingTest ? (
                                                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                                                ) : (
                                                    <Send className="w-4 h-4 mr-1.5" />
                                                )}
                                                Test Email
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="flex justify-between border-t bg-gray-50/50 p-6">
                                    <div className="text-sm text-gray-500">
                                        {smtpForm.recentlySuccessful && <span className="text-green-600">SMTP Settings Saved!</span>}
                                    </div>
                                    <Button disabled={smtpForm.processing || !isSmtpDirty}>
                                        <Save className="w-4 h-4 mr-2" /> Save SMTP Settings
                                    </Button>
                                </CardFooter>
                            </Card>
                        </form>
                    </div>

                    {/* Right Column: Branding & Login Customization */}
                    <div className="space-y-6">

                        {/* 1. Login Customization (Text) */}
                        <form onSubmit={submitLogin}>
                            <Card className="border-gray-200">
                                <CardHeader>
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 bg-primary/10 text-primary rounded-lg">
                                            <Layout className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <CardTitle>Login Page Text</CardTitle>
                                            <CardDescription>
                                                Customize the global welcome text on the login page.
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
                                </CardContent>
                                <CardFooter className="flex justify-between border-t bg-gray-50/50 p-6">
                                    <div className="text-sm text-gray-500">
                                        {loginForm.recentlySuccessful && <span className="text-green-600">Saved!</span>}
                                    </div>
                                    <Button disabled={loginForm.processing || !isLoginDirty}>
                                        <Save className="w-4 h-4 mr-2" /> Save Text
                                    </Button>
                                </CardFooter>
                            </Card>
                        </form>

                        {/* 2. Branding Assets Gallery (Images) */}
                        <Card className="border-gray-200">
                            <CardHeader>
                                <div className="flex items-center gap-2">
                                    <div className="p-2 bg-primary/10 text-primary rounded-lg">
                                        <ImageIcon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <CardTitle>Background Images</CardTitle>
                                        <CardDescription>
                                            Manage rotating background images.
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-6">

                                {/* Asset List */}
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {brandingAssets.map((asset) => (
                                        <div key={asset.id} className="group relative border rounded-lg overflow-hidden bg-slate-50">
                                            <div className="aspect-video w-full overflow-hidden">
                                                <img
                                                    src={asset.image_url}
                                                    alt="Branding"
                                                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                />
                                            </div>
                                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button
                                                            variant="destructive"
                                                            size="icon"
                                                            className="h-8 w-8 shadow-sm"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Delete Image?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This action cannot be undone. This will permanently delete the background image from the rotation list.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction
                                                                onClick={() => router.delete(route('admin.settings.destroy-asset', asset.id), { preserveScroll: true })}
                                                                className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
                                                            >
                                                                Delete Image
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <Separator />

                                {/* Add New Asset Form */}
                                <form onSubmit={submitAsset} className="space-y-4">
                                    <h3 className="text-sm font-medium text-gray-900">Add New Background Image</h3>

                                    <div className="space-y-4">
                                        <Label>Background Image</Label>

                                        {/* Preview Image */}
                                        <div className="relative aspect-video rounded-lg overflow-hidden border bg-slate-100 flex items-center justify-center group">
                                            {imagePreview ? (
                                                <img
                                                    src={imagePreview}
                                                    alt="Preview"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="text-center p-4">
                                                    <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                                    <p className="text-xs text-slate-500 font-medium">No image selected</p>
                                                </div>
                                            )}

                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                                <Label htmlFor="image" className="cursor-pointer bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-100 transition-colors">
                                                    {imagePreview ? 'Change Image' : 'Select Image'}
                                                </Label>
                                            </div>
                                        </div>

                                        <Input
                                            id="image"
                                            type="file"
                                            className="hidden"
                                            onChange={handleFileChange}
                                            accept="image/*"
                                            required={!assetForm.data.image}
                                        />

                                        {assetForm.data.image && (
                                            <p className="text-sm text-primary font-medium flex items-center gap-1">
                                                <ImageIcon className="w-3 h-3" /> {assetForm.data.image.name}
                                            </p>
                                        )}
                                        {assetForm.errors.image && <p className="text-sm text-red-500">{assetForm.errors.image}</p>}
                                    </div>

                                    <div className="flex justify-end">
                                        <Button disabled={assetForm.processing}>
                                            <Save className="w-4 h-4 mr-2" /> Upload Image
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
