import { User } from '@/types';
import { ApproverData } from '@/types/form-builder';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Trash2, Plus, ClipboardCheck } from 'lucide-react';

interface ProcessorUser {
    id: number;
    name: string;
    email: string;
}

interface ApproverSettingsProps {
    users: User[];
    processors: ProcessorUser[];
    processorId: number | null;
    setProcessorId: (id: number | null) => void;
    approvers: ApproverData[];
    approvalType: 'sequential' | 'parallel';
    setApprovalType: (type: 'sequential' | 'parallel') => void;
    addApprover: () => void;
    removeApprover: (index: number) => void;
    updateApprover: (index: number, key: keyof ApproverData, value: any) => void;
}

export function ApproverSettings({
    users,
    processors,
    processorId,
    setProcessorId,
    approvers,
    approvalType,
    setApprovalType,
    addApprover,
    removeApprover,
    updateApprover
}: ApproverSettingsProps) {
    return (
        <div className="w-full max-w-3xl mx-auto p-6 space-y-6 animate-in fade-in duration-500">
            <div className="text-center mb-8">
                <h2 className="text-2xl font-semibold text-gray-900">Approval Workflow</h2>
                <p className="text-gray-500 mt-2">Configure who needs to approve submissions from this form.</p>
            </div>

            <Card>
                <CardHeader className="pb-3 border-b bg-gray-50/50">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-medium">Approval Steps</CardTitle>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">Type:</span>
                            <Select
                                value={approvalType}
                                onValueChange={(val: any) => setApprovalType(val)}
                            >
                                <SelectTrigger className="w-32 h-8 text-xs bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="sequential">Sequential</SelectItem>
                                    <SelectItem value="parallel">Parallel</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {approvers.length === 0 ? (
                        <div className="p-8 text-center text-gray-400 text-sm">
                            No approvers added yet.
                        </div>
                    ) : (
                        <div className="divide-y">
                            {approvers.map((approver, index) => (
                                <div key={index} className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors group">
                                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-100 text-blue-600 font-bold text-xs shrink-0 border border-blue-200">
                                        {index + 1}
                                    </div>

                                    <div className="flex-1">
                                        <Select
                                            value={approver.user_id.toString()}
                                            onValueChange={(val) => updateApprover(index, 'user_id', parseInt(val))}
                                        >
                                            <SelectTrigger className="w-full !border-none !shadow-none bg-transparent hover:bg-white h-auto py-2 px-3 transition-all focus:!ring-0 !outline-none focus:!bg-white [&>span]:line-clamp-1">
                                                <div className="flex flex-col items-start gap-1">
                                                    <span className="font-medium text-gray-900 text-sm">
                                                        {users.find(u => u.id === approver.user_id)?.name || 'Select Approver'}
                                                    </span>
                                                    <span className="text-xs text-gray-400">
                                                        {users.find(u => u.id === approver.user_id)?.email || 'Click to select user'}
                                                    </span>
                                                </div>
                                            </SelectTrigger>
                                            <SelectContent>
                                                {users.map(user => (
                                                    <SelectItem key={user.id} value={user.id.toString()}>
                                                        <div className="flex flex-col text-left">
                                                            <span className="font-medium">{user.name}</span>
                                                            <span className="text-xs text-gray-400">{user.email}</span>
                                                        </div>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={() => removeApprover(index)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="flex justify-center">
                <Button
                    variant="outline"
                    className="border-dashed border-gray-300 text-gray-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50"
                    onClick={addApprover}
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Approval Step
                </Button>
            </div>

            <Card>
                <CardHeader className="pb-3 border-b bg-gray-50/50">
                    <div className="flex items-center gap-2">
                        <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                        <CardTitle className="text-base font-medium">Post-Approval Admin Processor (Optional)</CardTitle>
                    </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                    <p className="text-xs text-gray-500">
                        Pilih 1 personil dengan role <strong>Processor</strong> yang bertugas menindaklanjuti dokumen setelah seluruh pihak penyetuju (approver) memberikan persetujuan (misalnya proses transfer/pencairan anggaran).
                    </p>
                    <Select
                        value={processorId ? processorId.toString() : 'none'}
                        onValueChange={(val) => setProcessorId(val === 'none' ? null : parseInt(val))}
                    >
                        <SelectTrigger className="w-full bg-white">
                            <SelectValue placeholder="No post-approval processor" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">Tidak ada (Selesai setelah semua approval)</SelectItem>
                            {processors.map((proc) => (
                                <SelectItem key={proc.id} value={proc.id.toString()}>
                                    <div className="flex flex-col text-left">
                                        <span className="font-medium">{proc.name}</span>
                                        <span className="text-xs text-gray-400">{proc.email}</span>
                                    </div>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {processors.length === 0 && (
                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                            Belum ada user dengan role <strong>Processor</strong>. Atur role user di menu Manage Users terlebih dahulu.
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
