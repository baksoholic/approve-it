import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, Link } from '@inertiajs/react';
import { PageProps, User } from '@/types';
import { useState, useEffect, useRef } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    defaultDropAnimationSideEffects,
    DropAnimation,
    useDroppable
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
    ArrowLeft,
    Settings,
    Copy,
    GripVertical,
    Send,
    Eye,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/Components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/Components/ui/dialog";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";
import { Textarea } from "@/Components/ui/textarea";


// --- Shared Types ---
import { FormFieldData, ApproverData, FormData } from '@/types/form-builder';

// --- Partials ---
import { StructureItem } from './Partials/StructureItem';
import { CanvasPreview } from './Partials/CanvasPreview';
import { ElementsSelector } from './Partials/ElementsSelector';
import { ApproverSettings } from './Partials/ApproverSettings';
import { PropertiesSidebar } from './Partials/PropertiesSidebar';
import { FormPreview } from './Partials/FormPreview';

const DRAFT_KEY = 'form_builder_draft';

// --- Main Builder Component ---
export default function Builder({
    auth,
    users,
    processors = [],
    form,
    defaultName,
}: PageProps<{
    users: User[];
    processors?: { id: number; name: string; email: string }[];
    form?: FormData & { id: number };
    defaultName?: string;
}>) {
    const isEditing = !!form;
    const [activeTab, setActiveTab] = useState<'build' | 'approvals' | 'preview'>('build');
    const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [showNameModal, setShowNameModal] = useState(false);

    // Local state for modal inputs (so changes are only applied on Save)
    const [modalName, setModalName] = useState('');
    const [modalDescription, setModalDescription] = useState('');

    // Initial Data Setup
    const initialFields: FormFieldData[] = form?.fields ? form.fields.map((f: FormFieldData) => ({
        id: f.id ? f.id.toString() : `field-${Math.random().toString(36).substr(2, 9)}`,
        label: f.label,
        description: f.description,
        type: f.type,
        required: !!f.required,
        options: f.options || [],
        // Map settings
        multipleSelection: f.multipleSelection ?? false,
        selectionType: f.selectionType || 'unlimited',
        exactNumber: f.exactNumber || 1,
        rangeMin: f.rangeMin || 1,
        rangeMax: f.rangeMax || 2,
        randomize: !!f.randomize,
        hasOtherOption: !!f.hasOtherOption,
        minLength: f.minLength,
        maxLength: f.maxLength,
        minNumber: f.minNumber,
        maxNumber: f.maxNumber,
        showTime: !!(f.showTime ?? (f.type === 'datetime')),
        dateFormat: f.dateFormat || 'MM/DD/YYYY',
    })) : [];

    // Ensure we map approval_type correctly
    const initialApprovalType = (form?.approval_type === 'parallel' || form?.approval_type === 'sequential')
        ? form.approval_type
        : 'sequential';

    const initialApprovers: ApproverData[] = form?.approvers ? form.approvers.map((a: ApproverData) => ({
        user_id: a.user_id,
        order: a.order,
    })) : [];

    const { data, setData, post, put, processing, errors, isDirty } = useForm<FormData>({
        name: form?.name || defaultName || '',
        description: form?.description || '',
        approval_type: initialApprovalType,
        processor_id: form?.processor_id ?? null,
        fields: initialFields,
        approvers: initialApprovers,
    });

    // --- Form Title Focus Logic ---
    const titleInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (data.name.startsWith('Untitled Form') && titleInputRef.current) {
            titleInputRef.current.select();
        }
    }, []);

    // --- DnD Sensors ---
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // --- Field Operations ---

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string);
        setSelectedFieldId(event.active.id as string); // Select item on drag
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = data.fields.findIndex((f) => f.id === active.id);
            const newIndex = data.fields.findIndex((f) => f.id === over.id);
            setData('fields', arrayMove(data.fields, oldIndex, newIndex));
        }
        setActiveId(null);
    };

    const addField = (type: FormFieldData['type']) => {
        const newField: FormFieldData = {
            id: `field-${Math.random().toString(36).substr(2, 9)}`,
            label: 'Question',
            description: '',
            type,
            required: false,
            options: type === 'checkbox' ? ['Option 1', 'Option 2'] : [],
            // Multiple Select defaults
            ...(type === 'checkbox' && {
                multipleSelection: false,
                selectionType: 'unlimited' as const,
                exactNumber: 1,
                rangeMin: 1,
                rangeMax: 2,
                randomize: false,
                hasOtherOption: false,
            }),
            // Text validation defaults
            ...((type === 'text') && {
                minLength: 0,
                maxLength: 255,
            }),
            ...((type === 'textarea') && {
                minLength: 0,
                maxLength: 2000,
            }),
            // Number validation defaults
            ...(type === 'number' && {
                minNumber: undefined,
                maxNumber: undefined,
            }),
            // Date/Time and Date Range defaults
            ...((type === 'datetime' || type === 'daterange') && {
                showTime: type === 'datetime',
                dateFormat: 'MM/DD/YYYY',
            }),
        };

        const newFields = [...data.fields, newField];
        setData('fields', newFields);
        setSelectedFieldId(newField.id); // Auto select new field
    };

    const removeField = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const newFields = data.fields.filter(f => f.id !== id);
        setData('fields', newFields);
        if (selectedFieldId === id) {
            setSelectedFieldId(null);
        }
    };

    const updateField = (id: string, key: keyof FormFieldData, value: any) => {
        const newFields = data.fields.map(f => {
            if (f.id === id) {
                return { ...f, [key]: value };
            }
            return f;
        });
        setData('fields', newFields);
    };

    const selectedField = data.fields.find(f => f.id === selectedFieldId) || null;
    const selectedIndex = data.fields.findIndex(f => f.id === selectedFieldId);

    // --- Approver Operations ---

    const addApprover = () => {
        const newApprover: ApproverData = {
            user_id: 0,
            order: data.approvers.length + 1
        };
        setData('approvers', [...data.approvers, newApprover]);
    };

    const removeApprover = (index: number) => {
        const newApprovers = data.approvers.filter((_, i) => i !== index);
        // Re-index orders
        const reindexed = newApprovers.map((a, i) => ({ ...a, order: i + 1 }));
        setData('approvers', reindexed);
    };

    const updateApprover = (index: number, key: keyof ApproverData, value: any) => {
        const newApprovers = [...data.approvers];
        newApprovers[index] = { ...newApprovers[index], [key]: value };
        setData('approvers', newApprovers);
    };


    // --- Intercept History Navigation logic ---
    const [showExitWarning, setShowExitWarning] = useState(false);
    const [pendingUrl, setPendingUrl] = useState<string | null>(null);
    const isConfirmedRef = useRef(false);

    // Store state in ref for stable usage in event listeners
    const stateRef = useRef({ isDirty, isConfirmed: false });
    useEffect(() => {
        stateRef.current = { isDirty, isConfirmed: isConfirmedRef.current };
    }, [isDirty]);

    // Update isConfirmedRef when it changes (if managing it separately)
    // Actually simpler: just use stateRef for everything dynamic.
    // But isConfirmedRef is already a ref.

    useEffect(() => {
        const handlePopState = (event: PopStateEvent) => {
            if (stateRef.current.isDirty && !isConfirmedRef.current) {
                event.preventDefault();
                window.history.pushState(null, '', window.location.href);
                setPendingUrl('BACK');
                setShowExitWarning(true);
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []); // Empty dependency array = Stable subscription

    useEffect(() => {
        const handleInertiaStart = (event: CustomEvent) => {
            const visit = event.detail.visit;
            if (visit.method.toLowerCase() !== 'get') return; // Allow POST/PUT/DELETE

            if (stateRef.current.isDirty && !isConfirmedRef.current) {
                event.preventDefault();
                setPendingUrl(visit.url);
                setShowExitWarning(true);
            }
        };

        document.addEventListener('inertia:before' as any, handleInertiaStart);
        return () => {
            document.removeEventListener('inertia:before' as any, handleInertiaStart);
        };
    }, []); // Empty dependency array = Stable subscription


    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        // Validation
        const validationErrors: any = {};
        if (!data.name.trim()) validationErrors.name = "Form name is required";
        if (data.fields.length === 0) validationErrors.fields = "Add at least one question";

        // Validate Approvers
        if (data.approvers.length === 0) {
            validationErrors.approvers = "Add at least one approver";
        } else {
            data.approvers.forEach((a, i) => {
                if (!a.user_id) validationErrors[`approvers.${i}.user_id`] = "Select a user";
            });
        }

        // Check for duplicate approvers
        const approverIds = data.approvers.map(a => a.user_id).filter(id => id !== 0);
        const uniqueApproverIds = new Set(approverIds);
        if (approverIds.length !== uniqueApproverIds.size) {
            toast.error("Duplicate approvers detected. Please select different users.");
            return;
        }


        if (Object.keys(validationErrors).length > 0) {
            // Show specific error messages
            if (validationErrors.name) {
                toast.error(validationErrors.name);
                setShowNameModal(true);
            } else if (validationErrors.fields) {
                toast.error(validationErrors.fields);
                setActiveTab('build');
            } else if (validationErrors.approvers) {
                toast.error(validationErrors.approvers);
                setActiveTab('approvals');
            } else if (Object.keys(validationErrors).some(k => k.startsWith('approvers.'))) {
                toast.error("Please select a user for each approver");
                setActiveTab('approvals');
            }
            return;
        }

        const handleSuccess = () => {
            isConfirmedRef.current = true; // Allow exit
            localStorage.removeItem(DRAFT_KEY);
        };

        const handleError = (errors: Record<string, string>) => {
            // Show first error from backend validation
            const firstError = Object.values(errors)[0];
            if (firstError) {
                toast.error(firstError);
                // If it's a name error, open the name modal
                if (errors.name) {
                    setModalName(data.name);
                    setModalDescription(data.description);
                    setShowNameModal(true);
                }
            }
        };

        if (isEditing) {
            put(route('admin.forms.update', form.id), {
                onSuccess: handleSuccess,
                onError: handleError
            });
        } else {
            post(route('admin.forms.store'), {
                onSuccess: handleSuccess,
                onError: handleError
            });
        }
    };

    // Auto-save draft
    useEffect(() => {
        if (!isEditing && isDirty) {
            const draft = {
                name: data.name,
                description: data.description,
                fields: data.fields,
                approvers: data.approvers,
                approval_type: data.approval_type,
                timestamp: new Date().getTime()
            };
            localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        }
    }, [data, isEditing, isDirty]);

    // Load draft
    useEffect(() => {
        if (!isEditing) {
            const savedDraft = localStorage.getItem(DRAFT_KEY);
            if (savedDraft) {
                try {
                    const draft = JSON.parse(savedDraft);
                    // Check if draft is recent (e.g. 24h) if needed
                    toast("Restored unsaved draft", {
                        action: {
                            label: "Discard",
                            onClick: () => {
                                localStorage.removeItem(DRAFT_KEY);
                                window.location.reload();
                            }
                        }
                    });

                    setData(d => ({
                        ...d,
                        name: draft.name || d.name,
                        description: draft.description || d.description,
                        fields: draft.fields || d.fields,
                        approvers: draft.approvers || d.approvers,
                        approval_type: draft.approval_type || d.approval_type,
                    }));
                } catch (e) {
                    console.error("Failed to parse draft", e);
                }
            }
        }
    }, []);


    return (
        <AuthenticatedLayout header={false} showSidebar={false} noPadding={true} contentScrollable={false}>
            <Head title={isEditing ? `Edit ${data.name}` : "Create Form"} />

            <div className="h-full flex flex-col bg-gray-50 overflow-hidden">
                {/* --- Header --- */}
                <div className="bg-white border-b px-6 py-3 shrink-0 flex items-center justify-between z-20">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild className="mr-2">
                            <Link href={route('admin.forms.index')}>
                                <ArrowLeft className="h-5 w-5" />
                            </Link>
                        </Button>

                        <button
                            type="button"
                            onClick={() => {
                                setModalName(data.name);
                                setModalDescription(data.description);
                                setShowNameModal(true);
                            }}
                            className="font-medium text-gray-900 truncate max-w-[200px] hover:underline cursor-pointer"
                            title={data.name || 'Untitled'}
                        >
                            {data.name || 'Untitled'}
                        </button>

                        <div className="h-6 w-px bg-gray-200 mx-2" />

                        <div className="flex items-center gap-2">
                            <Button
                                variant={activeTab === 'build' ? 'secondary' : 'ghost'}
                                onClick={() => setActiveTab('build')}
                                className="text-sm rounded-full px-4"
                            >
                                Build
                            </Button>
                            <Button
                                variant={activeTab === 'approvals' ? 'secondary' : 'ghost'}
                                onClick={() => setActiveTab('approvals')}
                                className="text-sm rounded-full px-4"
                            >
                                Approvals
                            </Button>
                            <Button
                                variant={activeTab === 'preview' ? 'secondary' : 'ghost'}
                                onClick={() => setActiveTab('preview')}
                                className="text-sm rounded-full px-4"
                            >
                                <Eye className="h-4 w-4 mr-2" />
                                Preview
                            </Button>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-xs text-gray-400 mr-4">
                            {isDirty ? 'Unsaved changes' : 'All changes saved'}
                        </div>
                        <Button
                            onClick={submit}
                            disabled={processing}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-6"
                        >
                            <Send className="h-4 w-4 mr-2" />
                            {processing ? 'Saving...' : (isEditing ? 'Update' : 'Publish')}
                        </Button>
                    </div>
                </div>

                {/* --- Main Workspace --- */}
                <div className="flex-1 flex overflow-hidden">
                    {activeTab === 'build' ? (
                        <>
                            {/* --- LEFT: Structure Sidebar --- */}
                            <div className="w-64 bg-white border-r flex flex-col shrink-0">
                                <div className="p-4 border-b flex items-center justify-between">
                                    <h3 className="font-semibold text-sm">Structure</h3>
                                    <ElementsSelector addField={addField} />
                                </div>

                                <DndContext
                                    sensors={sensors}
                                    collisionDetection={closestCenter}
                                    onDragStart={handleDragStart}
                                    onDragEnd={handleDragEnd}
                                >
                                    <SortableContext items={data.fields.map(f => f.id)} strategy={verticalListSortingStrategy}>
                                        <div className="flex-1 overflow-y-auto p-2 space-y-1">
                                            {data.fields.map((field, index) => (
                                                <StructureItem
                                                    key={field.id}
                                                    field={field}
                                                    index={index}
                                                    isSelected={selectedFieldId === field.id}
                                                    onClick={() => setSelectedFieldId(field.id)}
                                                    onDelete={(e) => removeField(field.id, e)}
                                                />
                                            ))}

                                            {data.fields.length === 0 && (
                                                <div className="text-center py-8 text-gray-400 text-xs">
                                                    No fields yet.<br />Click + to add.
                                                </div>
                                            )}
                                        </div>
                                    </SortableContext>

                                    <DragOverlay dropAnimation={{
                                        sideEffects: defaultDropAnimationSideEffects({
                                            styles: {
                                                active: { opacity: '0.4' },
                                            },
                                        }),
                                    }}>
                                        {activeId ? (
                                            <div className="bg-white p-3 border rounded shadow-lg flex items-center gap-2">
                                                <div className="p-1"><GripVertical className="h-4 w-4" /></div>
                                                <span className="font-medium text-sm">Moving field...</span>
                                            </div>
                                        ) : null}
                                    </DragOverlay>
                                </DndContext>
                            </div>

                            {/* --- CENTER: Canvas --- */}
                            <div className="flex-1 bg-gray-50 overflow-y-auto" onClick={() => setSelectedFieldId(null)}>
                                <div className="min-h-full flex items-center justify-center p-8">
                                    <div onClick={(e) => e.stopPropagation()} className="w-full">
                                        {selectedField ? (
                                            <CanvasPreview
                                                field={selectedField}
                                                index={selectedIndex}
                                                updateField={updateField}
                                            />
                                        ) : (
                                            <div className="text-center text-gray-400">
                                                <div className="bg-white p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-sm">
                                                    <Settings className="h-6 w-6 text-gray-300" />
                                                </div>
                                                <p>Select a question from the sidebar to edit</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* --- RIGHT: Properties Sidebar --- */}
                            <div className="w-[320px] bg-white border-l flex flex-col shrink-0 z-10">
                                <PropertiesSidebar
                                    selectedField={selectedField}
                                    updateField={updateField}
                                />
                            </div>
                        </>
                    ) : (
                        // Fallback for Approvals / Preview tab
                        <div className="flex-1 w-full flex items-center justify-center bg-gray-50 overflow-y-auto">
                            {activeTab === 'approvals' && (
                                <ApproverSettings
                                    users={users}
                                    processors={processors}
                                    processorId={data.processor_id ?? null}
                                    setProcessorId={(val) => setData('processor_id', val)}
                                    approvers={data.approvers}
                                    approvalType={data.approval_type}
                                    setApprovalType={(val) => setData('approval_type', val)}
                                    addApprover={addApprover}
                                    removeApprover={removeApprover}
                                    updateApprover={updateApprover}
                                />
                            )}
                            {activeTab === 'preview' && (
                                <div className="w-full h-full p-8">
                                    <FormPreview
                                        fields={data.fields}
                                        formName={data.name}
                                        formDescription={data.description}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <AlertDialog open={showExitWarning} onOpenChange={setShowExitWarning}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Unsaved Changes</AlertDialogTitle>
                        <AlertDialogDescription>
                            You have unsaved changes. Are you sure you want to leave? Your draft will be lost.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => {
                            setPendingUrl(null);
                            setShowExitWarning(false);
                        }}>
                            Stay on page
                        </AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
                            onClick={() => {
                                localStorage.removeItem(DRAFT_KEY);
                                isConfirmedRef.current = true;

                                if (pendingUrl === 'BACK') {
                                    window.history.back();
                                } else if (pendingUrl) {
                                    router.visit(pendingUrl);
                                } else {
                                    router.visit(route('admin.forms.index'));
                                }
                            }}
                        >
                            Leave page
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Form Name/Description Edit Modal */}
            <Dialog
                open={showNameModal}
                onOpenChange={(open) => {
                    if (open) {
                        // Initialize modal with current values when opening
                        setModalName(data.name);
                        setModalDescription(data.description);
                    }
                    setShowNameModal(open);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Form Details</DialogTitle>
                        <DialogDescription>
                            Update the name and description of your form.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="form-name">Form Name</Label>
                            <Input
                                id="form-name"
                                value={modalName}
                                onChange={(e) => setModalName(e.target.value)}
                                placeholder="Enter form name"
                                className={!modalName.trim() ? 'border-red-500 focus-visible:ring-red-500' : ''}
                            />
                            {!modalName.trim() && (
                                <p className="text-sm text-red-500">Form name is required</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="form-description">Description (optional)</Label>
                            <Textarea
                                id="form-description"
                                value={modalDescription}
                                onChange={(e) => setModalDescription(e.target.value)}
                                placeholder="Enter form description"
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowNameModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={() => {
                                setData('name', modalName);
                                setData('description', modalDescription);
                                setShowNameModal(false);
                            }}
                            disabled={!modalName.trim()}
                        >
                            Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
