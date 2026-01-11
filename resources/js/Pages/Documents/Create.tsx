import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { PageProps } from '@/types';

interface Department {
    id: number;
    name: string;
}

interface Props extends PageProps {
    departments: Department[];
}

export default function Create({ auth, departments }: Props) {
    const { data, setData, post, processing, errors, reset } = useForm({
        title: '',
        description: '',
        department_id: '',
        file: null as File | null,
    });

    const [isDragging, setIsDragging] = useState(false);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('documents.store'));
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setData('file', e.dataTransfer.files[0]);
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center">
                    <Link href={route('documents.index')} className="text-gray-500 hover:text-gray-700 mr-4 transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                    </Link>
                    <h2 className="font-bold text-2xl text-gray-800 leading-tight">
                        Upload Document
                    </h2>
                </div>
            }
        >
            <Head title="Upload Document" />

            <div className="py-12 bg-gray-50 min-h-screen">
                <div className="max-w-3xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-xl sm:rounded-2xl border border-gray-100">
                        <div className="p-8 text-gray-900">
                            <form onSubmit={submit} className="space-y-6">
                                {/* Title Input */}
                                <div className="space-y-2">
                                    <InputLabel htmlFor="title" value="Document Title" className="text-lg font-semibold" />
                                    <TextInput
                                        id="title"
                                        className="mt-1 block w-full px-4 py-3 rounded-xl border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 shadow-sm transition-all"
                                        value={data.title}
                                        onChange={(e) => setData('title', e.target.value)}
                                        required
                                        isFocused
                                        placeholder="e.g. Proposal Kegiatan Agustus"
                                    />
                                    <InputError className="mt-2" message={errors.title} />
                                </div>

                                {/* Department Select */}
                                <div className="space-y-2">
                                    <InputLabel htmlFor="department_id" value="Destination Department" className="text-lg font-semibold" />
                                    <div className="relative">
                                        <select
                                            id="department_id"
                                            className="appearance-none mt-1 block w-full px-4 py-3 rounded-xl border-gray-300 bg-white focus:border-indigo-500 focus:ring-indigo-500 shadow-sm transition-all text-base"
                                            value={data.department_id}
                                            onChange={(e) => setData('department_id', e.target.value)}
                                            required
                                        >
                                            <option value="">Select Target Department...</option>
                                            {departments.map((dept) => (
                                                <option key={dept.id} value={dept.id}>
                                                    {dept.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                    <InputError className="mt-2" message={errors.department_id} />
                                </div>

                                {/* Description Textarea */}
                                <div className="space-y-2">
                                    <InputLabel htmlFor="description" value="Description" className="text-lg font-semibold" />
                                    <textarea
                                        id="description"
                                        className="mt-1 block w-full px-4 py-3 rounded-xl border-gray-300 bg-white focus:border-indigo-500 focus:ring-indigo-500 shadow-sm transition-all text-base"
                                        value={data.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                        required
                                        rows={5}
                                        placeholder="Explain the details of this document..."
                                    />
                                    <InputError className="mt-2" message={errors.description} />
                                </div>

                                {/* File Dropzone */}
                                <div className="space-y-2">
                                    <InputLabel htmlFor="file" value="Attachment" className="text-lg font-semibold" />
                                    <div
                                        className={`mt-2 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-xl transition-all duration-200 cursor-pointer ${isDragging
                                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                                                : 'border-gray-300 hover:border-indigo-400 hover:bg-gray-50/50'
                                            }`}
                                        onDragOver={handleDragOver}
                                        onDragLeave={handleDragLeave}
                                        onDrop={handleDrop}
                                        onClick={() => document.getElementById('file')?.click()}
                                    >
                                        <div className="space-y-1 text-center">
                                            {data.file ? (
                                                <div className="flex flex-col items-center">
                                                    <svg className="mx-auto h-12 w-12 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <p className="mt-2 text-sm text-gray-900 font-medium">{data.file.name}</p>
                                                    <p className="text-xs text-gray-500">{(data.file.size / 1024 / 1024).toFixed(2)} MB</p>
                                                    <button
                                                        type="button"
                                                        className="mt-2 text-indigo-600 hover:text-indigo-500 text-sm font-medium"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setData('file', null);
                                                        }}
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            ) : (
                                                <>
                                                    <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                                                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                    <div className="flex text-sm text-gray-600">
                                                        <label htmlFor="file" className="relative cursor-pointer bg-transparent rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                                                            <span>Upload a file</span>
                                                            <input
                                                                id="file"
                                                                name="file"
                                                                type="file"
                                                                className="sr-only"
                                                                onChange={(e) => setData('file', e.target.files ? e.target.files[0] : null)}
                                                            />
                                                        </label>
                                                        <p className="pl-1">or drag and drop</p>
                                                    </div>
                                                    <p className="text-xs text-gray-500">PDF, DOCX, PNG, JPG up to 10MB</p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    <InputError className="mt-2" message={errors.file} />
                                </div>

                                <div className="pt-4 flex items-center justify-end border-t border-gray-100">
                                    <Link
                                        href={route('documents.index')}
                                        className="mr-4 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
                                    >
                                        Cancel
                                    </Link>
                                    <PrimaryButton
                                        disabled={processing}
                                        className="h-12 px-8 text-base bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5"
                                    >
                                        {processing ? 'Uploading...' : 'Submit Document'}
                                    </PrimaryButton>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
