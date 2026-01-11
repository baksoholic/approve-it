import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';

interface Role {
    id: number;
    name: string;
    key: string;
}

interface Unit {
    id: number;
    name: string;
}

interface Department {
    id: number;
    name: string;
}

export default function Create({ roles, units, departments }: { roles: Role[], units: Unit[], departments: Department[] }) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        role_id: '',
        unit_id: '',
        department_id: '',
    });

    const [selectedRoleKey, setSelectedRoleKey] = useState<string>('');

    const handleRoleChange = (roleId: string) => {
        setData('role_id', roleId);
        const role = roles.find(r => r.id.toString() === roleId);
        setSelectedRoleKey(role?.key || '');

        // Reset irrelevant fields based on role
        if (role?.key === 'kabid') {
            setData((data) => ({ ...data, role_id: roleId, unit_id: '' }));
        } else if (role?.key === 'kanit' || role?.key === 'guru') {
            setData((data) => ({ ...data, role_id: roleId, department_id: '' }));
        } else {
            setData((data) => ({ ...data, role_id: roleId }));
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('users.store'));
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="font-bold text-2xl text-gray-800 leading-tight">
                    Create User
                </h2>
            }
        >
            <Head title="Create User" />

            <div className="py-12 bg-gray-50 min-h-screen">
                <div className="max-w-2xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-xl sm:rounded-2xl p-8 border border-gray-100">
                        <form onSubmit={submit} className="space-y-6">
                            <div>
                                <InputLabel htmlFor="name" value="Name" />
                                <TextInput
                                    id="name"
                                    className="mt-1 block w-full"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                    isFocused
                                    autoComplete="name"
                                />
                                <InputError className="mt-2" message={errors.name} />
                            </div>

                            <div>
                                <InputLabel htmlFor="email" value="Email" />
                                <TextInput
                                    id="email"
                                    type="email"
                                    className="mt-1 block w-full"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    required
                                    autoComplete="username"
                                />
                                <InputError className="mt-2" message={errors.email} />
                            </div>

                            <div>
                                <InputLabel htmlFor="password" value="Password" />
                                <TextInput
                                    id="password"
                                    type="password"
                                    className="mt-1 block w-full"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    required
                                    autoComplete="new-password"
                                />
                                <InputError className="mt-2" message={errors.password} />
                            </div>

                            <div>
                                <InputLabel htmlFor="password_confirmation" value="Confirm Password" />
                                <TextInput
                                    id="password_confirmation"
                                    type="password"
                                    className="mt-1 block w-full"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    required
                                    autoComplete="new-password"
                                />
                                <InputError className="mt-2" message={errors.password_confirmation} />
                            </div>

                            <div>
                                <InputLabel htmlFor="role_id" value="Role" />
                                <select
                                    id="role_id"
                                    className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                    value={data.role_id}
                                    onChange={(e) => handleRoleChange(e.target.value)}
                                    required
                                >
                                    <option value="">Select Role</option>
                                    {roles.map(role => (
                                        <option key={role.id} value={role.id}>{role.name}</option>
                                    ))}
                                </select>
                                <InputError className="mt-2" message={errors.role_id} />
                            </div>

                            {/* Conditional Fields based on Role */}
                            {(selectedRoleKey === 'kanit' || selectedRoleKey === 'guru') && (
                                <div>
                                    <InputLabel htmlFor="unit_id" value="Unit Assignment" />
                                    <select
                                        id="unit_id"
                                        className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                        value={data.unit_id}
                                        onChange={(e) => setData('unit_id', e.target.value)}
                                        required
                                    >
                                        <option value="">Select Unit</option>
                                        {units.map(unit => (
                                            <option key={unit.id} value={unit.id}>{unit.name}</option>
                                        ))}
                                    </select>
                                    <InputError className="mt-2" message={errors.unit_id} />
                                </div>
                            )}

                            {selectedRoleKey === 'kabid' && (
                                <div>
                                    <InputLabel htmlFor="department_id" value="Department Assignment" />
                                    <select
                                        id="department_id"
                                        className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                        value={data.department_id}
                                        onChange={(e) => setData('department_id', e.target.value)}
                                        required
                                    >
                                        <option value="">Select Department</option>
                                        {departments.map(dept => (
                                            <option key={dept.id} value={dept.id}>{dept.name}</option>
                                        ))}
                                    </select>
                                    <InputError className="mt-2" message={errors.department_id} />
                                </div>
                            )}

                            <div className="flex items-center justify-end">
                                <PrimaryButton className="ml-4" disabled={processing}>
                                    Create User
                                </PrimaryButton>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
