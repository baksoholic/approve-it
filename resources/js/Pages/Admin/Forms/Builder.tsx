import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { PageProps, User } from '@/types';
import { useState } from 'react';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import PrimaryButton from '@/Components/PrimaryButton';
import DangerButton from '@/Components/DangerButton';
import SecondaryButton from '@/Components/SecondaryButton';

interface FormFieldData {
    id?: number;
    label: string;
    type: 'text' | 'number' | 'select' | 'checkbox' | 'file';
    required: boolean;
    options: string[] | null; // For select/checkbox, storing simple string array for now
}

interface ApproverData {
    user_id: number;
    order: number;
}

interface FormData {
    name: string;
    description: string;
    approval_type: 'sequential' | 'parallel';
    fields: FormFieldData[];
    approvers: ApproverData[];
}

export default function Builder({ auth, users, form }: PageProps<{ users: User[], form?: any }>) {
    const isEditing = !!form;

    // Initial State Setup
    const initialFields: FormFieldData[] = form?.fields ? form.fields.map((f: any) => ({
        label: f.label,
        type: f.type,
        required: !!f.required,
        options: f.options || [],
    })) : [{ label: '', type: 'text', required: false, options: [] }];

    const initialApprovers: ApproverData[] = form?.approvers ? form.approvers.map((a: any) => ({
        user_id: a.user_id,
        order: a.order,
    })) : [{ user_id: 0, order: 1 }];

    const { data, setData, post, put, processing, errors } = useForm<FormData>({
        name: form?.name || '',
        description: form?.description || '',
        approval_type: form?.approval_type || 'sequential',
        fields: initialFields,
        approvers: initialApprovers,
    });

    // Helper functions for Fields
    const addField = () => {
        setData('fields', [...data.fields, { label: '', type: 'text', required: false, options: [] }]);
    };

    const removeField = (index: number) => {
        const newFields = [...data.fields];
        newFields.splice(index, 1);
        setData('fields', newFields);
    };

    const updateField = (index: number, field: keyof FormFieldData, value: any) => {
        const newFields = [...data.fields];
        // @ts-ignore
        newFields[index][field] = value;
        setData('fields', newFields);
    };

    // Helper functions for Approvers
    const addApprover = () => {
        const nextOrder = data.approval_type === 'sequential' ? data.approvers.length + 1 : 1;
        setData('approvers', [...data.approvers, { user_id: 0, order: nextOrder }]);
    };

    const removeApprover = (index: number) => {
        const newApprovers = [...data.approvers];
        newApprovers.splice(index, 1);
        // Recalculate orders if sequential
        if (data.approval_type === 'sequential') {
            newApprovers.forEach((app, idx) => app.order = idx + 1);
        }
        setData('approvers', newApprovers);
    };

    const updateApprover = (index: number, field: keyof ApproverData, value: any) => {
        const newApprovers = [...data.approvers];
        // @ts-ignore
        newApprovers[index][field] = value;
        setData('approvers', newApprovers);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isEditing) {
            put(route('admin.forms.update', form.id));
        } else {
            post(route('admin.forms.store'));
        }
    };

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">{isEditing ? 'Edit Form' : 'Create Custom Form'}</h2>}
        >
            <Head title="Form Builder" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <form onSubmit={submit} className="bg-white overflow-hidden shadow-sm sm:rounded-lg p-6 space-y-8">

                        {/* 1. Basic Info */}
                        <div className="border-b pb-6">
                            <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
                            <div className="grid grid-cols-1 gap-6">
                                <div>
                                    <InputLabel htmlFor="name" value="Form Name (e.g., Pengajuan Dana)" />
                                    <TextInput
                                        id="name"
                                        type="text"
                                        className="mt-1 block w-full"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        required
                                    />
                                    <InputError message={errors.name} className="mt-2" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="description" value="Description" />
                                    <TextInput
                                        id="description"
                                        className="mt-1 block w-full"
                                        value={data.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* 2. Form Fields */}
                        <div className="border-b pb-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-medium text-gray-900">Form Fields</h3>
                                <SecondaryButton onClick={addField}>+ Add Field</SecondaryButton>
                            </div>

                            <div className="space-y-4">
                                {data.fields.map((field, index) => (
                                    <div key={index} className="flex gap-4 items-start p-4 bg-gray-50 rounded-lg border">
                                        <div className="flex-1 space-y-2">
                                            <InputLabel value="Label / Question" />
                                            <TextInput
                                                className="w-full"
                                                value={field.label}
                                                onChange={(e) => updateField(index, 'label', e.target.value)}
                                                placeholder="e.g., Subject Project"
                                                required
                                            />
                                        </div>
                                        <div className="w-1/4 space-y-2">
                                            <InputLabel value="Type" />
                                            <select
                                                className="w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                value={field.type}
                                                onChange={(e) => updateField(index, 'type', e.target.value)}
                                            >
                                                <option value="text">Text Input</option>
                                                <option value="number">Number Input</option>
                                                <option value="select">Dropdown (Select)</option>
                                                <option value="checkbox">Checkbox</option>
                                                <option value="file">File Upload (Document)</option>
                                            </select>
                                        </div>

                                        {(field.type === 'select' || field.type === 'checkbox') && (
                                            <div className="w-1/3 space-y-2">
                                                <InputLabel value="Options (comma separated)" />
                                                <TextInput
                                                    className="w-full"
                                                    value={Array.isArray(field.options) ? field.options.join(',') : ''}
                                                    onChange={(e) => updateField(index, 'options', e.target.value.split(','))}
                                                    placeholder="Option A, Option B"
                                                />
                                            </div>
                                        )}

                                        <div className="w-20 pt-8 flex items-center">
                                            <label className="flex items-center space-x-2">
                                                <input
                                                    type="checkbox"
                                                    className="rounded border-gray-300 text-indigo-600 shadow-sm focus:ring-indigo-500"
                                                    checked={field.required}
                                                    onChange={(e) => updateField(index, 'required', e.target.checked)}
                                                />
                                                <span className="text-sm text-gray-600">Req.</span>
                                            </label>
                                        </div>

                                        <div className="pt-7">
                                            <DangerButton type="button" onClick={() => removeField(index)}>
                                                X
                                            </DangerButton>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 3. Approvers Configuration */}
                        <div className="border-b pb-6">
                            <h3 className="text-lg font-medium text-gray-900 mb-4">Approval Workflow</h3>

                            <div className="mb-6">
                                <InputLabel value="Approval Type" className="mb-2" />
                                <div className="flex space-x-4">
                                    <label className="flex items-center p-3 border rounded cursor-pointer hover:bg-gray-50">
                                        <input
                                            type="radio"
                                            name="approval_type"
                                            value="sequential"
                                            checked={data.approval_type === 'sequential'}
                                            onChange={(e) => {
                                                const newApprovers = data.approvers.map((a, i) => ({ ...a, order: i + 1 }));
                                                setData((data) => ({ ...data, approval_type: 'sequential', approvers: newApprovers }));
                                            }}
                                            className="mr-2"
                                        />
                                        <div>
                                            <span className="font-bold block">Sequential (Step-by-Step)</span>
                                            <span className="text-sm text-gray-500">Approver 1 -&gt; Approver 2 -&gt; Done</span>
                                        </div>
                                    </label>
                                    <label className="flex items-center p-3 border rounded cursor-pointer hover:bg-gray-50">
                                        <input
                                            type="radio"
                                            name="approval_type"
                                            value="parallel"
                                            checked={data.approval_type === 'parallel'}
                                            onChange={(e) => setData('approval_type', 'parallel')}
                                            className="mr-2"
                                        />
                                        <div>
                                            <span className="font-bold block">Parallel (Simultaneous)</span>
                                            <span className="text-sm text-gray-500">All approvers receive it at once. All must approve.</span>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="text-md font-medium text-gray-700">Approvers List</h4>
                                    <SecondaryButton onClick={addApprover}>+ Add Approver</SecondaryButton>
                                </div>
                                {data.approvers.map((approver, index) => (
                                    <div key={index} className="flex gap-4 items-center p-3 bg-gray-50 rounded border">
                                        <div className="w-10 font-bold text-gray-500">
                                            #{data.approval_type === 'sequential' ? index + 1 : '-'}
                                        </div>
                                        <div className="flex-1">
                                            <select
                                                className="w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                                value={approver.user_id}
                                                onChange={(e) => updateApprover(index, 'user_id', parseInt(e.target.value))}
                                                required
                                            >
                                                <option value="0">-- Select User --</option>
                                                {users.map(u => (
                                                    <option key={u.id} value={u.id}>
                                                        {u.name} ({u.role?.name || 'User'})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="w-24 text-sm text-gray-500">
                                            {data.approval_type === 'sequential'
                                                ? (index === 0 ? 'First Approver' : 'Next Step')
                                                : 'Requires Approval'}
                                        </div>
                                        <DangerButton type="button" onClick={() => removeApprover(index)}>Remove</DangerButton>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center justify-end">
                            <PrimaryButton disabled={processing}>{isEditing ? 'Update Form' : 'Create Form'}</PrimaryButton>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
