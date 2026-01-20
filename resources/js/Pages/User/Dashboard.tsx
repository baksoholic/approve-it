import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react'; // Add Link
import { PageProps } from '@/types';
import { useState } from 'react';
import PrimaryButton from '@/Components/PrimaryButton';
import DangerButton from '@/Components/DangerButton';
import SecondaryButton from '@/Components/SecondaryButton';
import Modal from '@/Components/Modal'; // Assuming we have a Modal component
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';

interface Form {
    id: number;
    name: string;
    description: string;
}

interface Submission {
    id: number;
    created_at: string;
    status: 'pending' | 'approved' | 'rejected';
    form: Form;
    approvals: any[];
}

interface IncomingApproval {
    id: number;
    submission: {
        id: number;
        user: { name: string };
        form: { name: string };
        created_at: string;
        values: { value: string; field: { label: string; type: string } }[];
    };
}

export default function Dashboard({ auth, forms, mySubmissions, incomingApprovals }: PageProps<{
    forms: Form[],
    mySubmissions: Submission[],
    incomingApprovals: IncomingApproval[]
}>) {
    const [activeTab, setActiveTab] = useState<'forms' | 'my-submissions' | 'approvals'>('forms');
    const [selectedApproval, setSelectedApproval] = useState<IncomingApproval | null>(null);
    const [note, setNote] = useState('');

    const { data, setData, patch, processing, reset } = useForm({
        status: 'approved',
        note: '',
    });

    const openApprovalModal = (approval: IncomingApproval, action: 'approved' | 'rejected') => {
        setSelectedApproval(approval);
        setData('status', action);
        setData('note', '');
    };

    const closeApprovalModal = () => {
        setSelectedApproval(null);
        reset();
    };

    const submitApproval = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedApproval) return;

        patch(route('submissions.update-status', selectedApproval.submission.id), {
            onSuccess: () => closeApprovalModal(),
        });
    };

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Dashboard</h2>}
        >
            <Head title="Dashboard" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">

                    {/* Tabs */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="border-b border-gray-200">
                            <nav className="-mb-px flex">
                                <button
                                    onClick={() => setActiveTab('forms')}
                                    className={`w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm ${activeTab === 'forms'
                                        ? 'border-indigo-500 text-indigo-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                        }`}
                                >
                                    Available Forms
                                </button>
                                <button
                                    onClick={() => setActiveTab('my-submissions')}
                                    className={`w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm ${activeTab === 'my-submissions'
                                        ? 'border-indigo-500 text-indigo-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                        }`}
                                >
                                    My Submissions
                                </button>
                                <button
                                    onClick={() => setActiveTab('approvals')}
                                    className={`w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm ${activeTab === 'approvals'
                                        ? 'border-indigo-500 text-indigo-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                        }`}
                                >
                                    Incoming Approvals <span className="ml-1 bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-xs">{incomingApprovals.length}</span>
                                </button>
                            </nav>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg p-6">

                        {/* 1. Available Forms */}
                        {activeTab === 'forms' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {forms.map(form => (
                                    <div key={form.id} className="border rounded-lg p-6 hover:shadow-lg transition">
                                        <h3 className="text-xl font-bold mb-2">{form.name}</h3>
                                        <p className="text-gray-600 mb-4">{form.description}</p>
                                        <Link
                                            href={route('forms.show', form.id)}
                                            className="inline-flex items-center px-4 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700 focus:bg-indigo-700 active:bg-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition ease-in-out duration-150"
                                        >
                                            Submit Form
                                        </Link>
                                    </div>
                                ))}
                                {forms.length === 0 && <p className="text-gray-500">No forms available at the moment.</p>}
                            </div>
                        )}

                        {/* 2. My Submissions */}
                        {activeTab === 'my-submissions' && (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead>
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {mySubmissions.map(sub => (
                                            <tr key={sub.id}>
                                                <td className="px-6 py-4 whitespace-nowrap">{sub.form.name}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">{new Date(sub.created_at).toLocaleDateString()}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${sub.status === 'approved' ? 'bg-green-100 text-green-800' :
                                                        sub.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                                            'bg-yellow-100 text-yellow-800'
                                                        }`}>
                                                        {sub.status.toUpperCase()}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-xs space-y-1">
                                                        {sub.approvals.map((app: any, idx: number) => (
                                                            <div key={idx} className="flex items-center">
                                                                <span className={`w-2 h-2 rounded-full mr-2 ${app.status === 'approved' ? 'bg-green-500' :
                                                                    app.status === 'rejected' ? 'bg-red-500' :
                                                                        'bg-gray-300'
                                                                    }`}></span>
                                                                {app.user.name}: {app.status}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {mySubmissions.length === 0 && (
                                            <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500">No submissions yet.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* 3. Incoming Approvals */}
                        {activeTab === 'approvals' && (
                            <div className="space-y-6">
                                {incomingApprovals.map(approval => (
                                    <div key={approval.id} className="border rounded-lg p-6 bg-yellow-50 border-yellow-200">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h3 className="text-lg font-bold">{approval.submission.form.name}</h3>
                                                <p className="text-sm text-gray-600">From: {approval.submission.user.name}</p>
                                                <p className="text-sm text-gray-500">{new Date(approval.submission.created_at).toLocaleString()}</p>
                                            </div>
                                            <div className="flex space-x-2">
                                                <PrimaryButton onClick={() => openApprovalModal(approval, 'approved')}>Approve</PrimaryButton>
                                                <DangerButton onClick={() => openApprovalModal(approval, 'rejected')}>Reject</DangerButton>
                                            </div>
                                        </div>

                                        <div className="bg-white p-4 rounded border">
                                            <h4 className="font-medium mb-2 text-sm text-gray-700">Submission Details:</h4>
                                            <dl className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                                                {approval.submission.values.map((val, idx) => (
                                                    <div key={idx} className="sm:col-span-1">
                                                        <dt className="text-sm font-medium text-gray-500">{val.field.label}</dt>
                                                        <dd className="mt-1 text-sm text-gray-900 break-words">
                                                            {val.field.type === 'file' ? (() => {
                                                                let fileValue = val.value;
                                                                let isUploading = false;
                                                                try {
                                                                    const parsed = JSON.parse(val.value);
                                                                    if (parsed && typeof parsed === 'object' && parsed.status === 'uploading') {
                                                                        isUploading = true;
                                                                        fileValue = parsed.original_name;
                                                                    }
                                                                } catch (e) { }

                                                                if (isUploading) {
                                                                    return (
                                                                        <span className="flex items-center text-yellow-600">
                                                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-yellow-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                                            </svg>
                                                                            Uploading {fileValue}... (Please wait)
                                                                        </span>
                                                                    );
                                                                }

                                                                return (
                                                                    <a href="#" className="text-blue-600 hover:underline">View Document (Google Drive)</a>
                                                                    // Note: In real app, generate signed URL
                                                                );
                                                            })() : val.value}
                                                        </dd>
                                                    </div>
                                                ))}
                                            </dl>
                                        </div>
                                    </div>
                                ))}
                                {incomingApprovals.length === 0 && <p className="text-gray-500">No pending approvals.</p>}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Approval Modal */}
            <Modal show={!!selectedApproval} onClose={closeApprovalModal}>
                <div className="p-6">
                    <h2 className="text-lg font-medium text-gray-900 mb-4">
                        {data.status === 'approved' ? 'Approve' : 'Reject'} Submission
                    </h2>

                    <form onSubmit={submitApproval}>
                        <div className="mb-4">
                            <InputLabel htmlFor="note" value="Note (Optional)" />
                            <TextInput
                                id="note"
                                className="mt-1 block w-full"
                                value={data.note}
                                onChange={(e) => setData('note', e.target.value)}
                                placeholder="Add a comment..."
                            />
                        </div>

                        <div className="flex justify-end gap-2">
                            <SecondaryButton onClick={closeApprovalModal}>Cancel</SecondaryButton>
                            {data.status === 'approved' ? (
                                <PrimaryButton disabled={processing}>Confirm Approve</PrimaryButton>
                            ) : (
                                <DangerButton disabled={processing}>Confirm Reject</DangerButton>
                            )}
                        </div>
                    </form>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
