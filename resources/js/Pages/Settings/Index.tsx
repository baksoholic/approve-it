import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import { FormEventHandler } from 'react';

interface Props {
    auth: any;
    settings: {
        google_client_id: string;
        google_client_secret: string;
        google_refresh_token: string;
        google_folder_id: string;
    };
}

export default function Settings({ auth, settings }: Props) {
    const { data, setData, patch, processing, errors, recentlySuccessful } = useForm({
        google_client_id: settings.google_client_id,
        google_client_secret: settings.google_client_secret,
        google_refresh_token: settings.google_refresh_token,
        google_folder_id: settings.google_folder_id,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('admin.settings.update'));
    };

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Settings</h2>}
        >
            <Head title="Settings" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            <h3 className="text-lg font-medium text-gray-900 mb-6">Google Drive Configuration</h3>

                            <form onSubmit={submit} className="space-y-6 max-w-xl">
                                <div>
                                    <InputLabel htmlFor="google_client_id" value="Google Client ID" />
                                    <TextInput
                                        id="google_client_id"
                                        className="mt-1 block w-full"
                                        value={data.google_client_id}
                                        onChange={(e) => setData('google_client_id', e.target.value)}
                                        required
                                    />
                                    <InputError className="mt-2" message={errors.google_client_id} />
                                </div>

                                <div>
                                    <InputLabel htmlFor="google_client_secret" value="Google Client Secret" />
                                    <TextInput
                                        id="google_client_secret"
                                        type="password"
                                        className="mt-1 block w-full"
                                        value={data.google_client_secret}
                                        onChange={(e) => setData('google_client_secret', e.target.value)}
                                        required
                                    />
                                    <InputError className="mt-2" message={errors.google_client_secret} />
                                </div>

                                <div>
                                    <InputLabel htmlFor="google_refresh_token" value="Google Refresh Token" />
                                    <TextInput
                                        id="google_refresh_token"
                                        type="password"
                                        className="mt-1 block w-full"
                                        value={data.google_refresh_token}
                                        onChange={(e) => setData('google_refresh_token', e.target.value)}
                                        required
                                    />
                                    <InputError className="mt-2" message={errors.google_refresh_token} />
                                </div>

                                <div>
                                    <InputLabel htmlFor="google_folder_id" value="Folder ID" />
                                    <TextInput
                                        id="google_folder_id"
                                        className="mt-1 block w-full"
                                        value={data.google_folder_id}
                                        onChange={(e) => setData('google_folder_id', e.target.value)}
                                        placeholder="Optional"
                                    />
                                    <InputError className="mt-2" message={errors.google_folder_id} />
                                    <p className="mt-1 text-sm text-gray-500">
                                        ID of the Google Drive folder where documents will be uploaded. Leave empty for root.
                                    </p>
                                </div>

                                <div className="flex items-center gap-4">
                                    <PrimaryButton disabled={processing}>Save Settings</PrimaryButton>

                                    {recentlySuccessful && (
                                        <p className="text-sm text-gray-600">Saved.</p>
                                    )}
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
