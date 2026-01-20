import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, usePage } from '@inertiajs/react'; // Add useForm
import { PageProps } from '@/types';
import PrimaryButton from '@/Components/PrimaryButton';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import { useState } from 'react';

interface FormField {
    id: number;
    label: string;
    name: string; // slug
    type: 'text' | 'number' | 'select' | 'checkbox' | 'file';
    required: boolean;
    options: string[] | null;
}

interface Form {
    id: number;
    name: string;
    description: string;
    fields: FormField[];
}

export default function Show({ auth, form }: PageProps<{ form: Form }>) {
    const { config } = usePage<PageProps>().props;
    const MAX_FILE_SIZE_MB = config.max_upload_size / 1024; // KB to MB
    const MAX_FILE_SIZE = config.max_upload_size * 1024; // KB to Bytes

    // Dynamically build initial form data object
    const initialData: any = {};
    form.fields.forEach(field => {
        initialData[field.name] = ''; // Default empty
    });

    const { data, setData, post, processing, errors, progress, setError, clearErrors } = useForm({
        fields: initialData
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('forms.store', form.id));
    };

    const handleFieldChange = (fieldName: string, value: any) => {
        setData('fields', {
            ...data.fields,
            [fieldName]: value
        });
    };

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Submit: {form.name}</h2>}
        >
            <Head title={form.name} />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <form onSubmit={submit} className="bg-white overflow-hidden shadow-sm sm:rounded-lg p-6 space-y-6">

                        <div className="mb-6">
                            <p className="text-gray-600">{form.description}</p>
                        </div>

                        {form.fields.map((field) => (
                            <div key={field.id}>
                                <InputLabel htmlFor={field.name} value={field.label + (field.required ? ' *' : '')} />

                                {field.type === 'text' && (
                                    <TextInput
                                        id={field.name}
                                        type="text"
                                        className="mt-1 block w-full"
                                        value={data.fields[field.name]}
                                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                        required={field.required}
                                    />
                                )}

                                {field.type === 'number' && (
                                    <TextInput
                                        id={field.name}
                                        type="number"
                                        className="mt-1 block w-full"
                                        value={data.fields[field.name]}
                                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                        required={field.required}
                                    />
                                )}

                                {field.type === 'select' && field.options && (
                                    <select
                                        id={field.name}
                                        className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                        value={data.fields[field.name]}
                                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                        required={field.required}
                                    >
                                        <option value="">-- Select --</option>
                                        {field.options.map((opt, idx) => (
                                            <option key={idx} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                )}

                                {field.type === 'file' && (
                                    <input
                                        id={field.name}
                                        type="file"
                                        className={`mt-1 block w-full text-sm text-gray-500
                                            file:mr-4 file:py-2 file:px-4
                                            file:rounded-md file:border-0
                                            file:text-sm file:font-semibold
                                            file:bg-indigo-50 file:text-indigo-700
                                            hover:file:bg-indigo-100
                                            border rounded-md px-2 py-1
                                            ${errors[`fields.${field.name}` as keyof typeof errors] ? 'border-red-500 focus:border-red-500 ring-red-500' : 'border-gray-300'}`}
                                        onChange={(e) => {
                                            const file = e.target.files ? e.target.files[0] : null;
                                            if (file) {
                                                if (file.size > MAX_FILE_SIZE) {
                                                    setError(`fields.${field.name}` as any, `File size exceeds the ${MAX_FILE_SIZE_MB}MB limit. Your file is ${(file.size / (1024 * 1024)).toFixed(2)}MB.`);
                                                    e.target.value = ''; // Reset input
                                                    handleFieldChange(field.name, null);
                                                } else {
                                                    clearErrors(`fields.${field.name}` as any);
                                                    handleFieldChange(field.name, file);
                                                }
                                            } else {
                                                handleFieldChange(field.name, null);
                                            }
                                        }}
                                        required={field.required}
                                    />
                                )}

                                <InputError message={errors[`fields.${field.name}` as keyof typeof errors]} className="mt-2" />
                            </div>
                        ))}

                        {progress && (
                            <div className="w-full bg-gray-200 rounded-full h-2.5 mb-4">
                                <div
                                    className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
                                    style={{ width: `${progress.percentage}%` }}
                                ></div>
                                <div className="text-sm text-gray-600 mt-1 text-right">{progress.percentage}% Uploaded</div>
                            </div>
                        )}

                        <div className="flex items-center justify-end">
                            <PrimaryButton disabled={processing}>
                                {processing ? 'Submitting...' : 'Submit Application'}
                            </PrimaryButton>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
