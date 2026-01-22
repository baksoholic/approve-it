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
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Plus,
    GripVertical,
    Trash2,
    AlignLeft,
    CheckSquare,
    Upload,
    Hash,
    List,
    MoreVertical,
    Settings,
    Type,
    Copy,
    CornerDownRight,
    Calendar,
    Link as LinkIcon
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/Components/ui/dialog";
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
import { Label } from '@/Components/ui/label';
import { Switch } from '@/Components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/Components/ui/card';
import { ScrollArea } from '@/Components/ui/scroll-area';
import { Separator } from '@/Components/ui/separator';
import { Textarea } from '@/Components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/Components/ui/tabs";
import { cn } from '@/lib/utils';
import InputError from '@/Components/InputError';
import { Badge } from "@/Components/ui/badge";
import { SidebarTrigger } from '@/Components/ui/sidebar';

// --- Types ---
interface FormFieldData {
    id: string;
    label: string;
    description?: string;
    type: 'text' | 'number' | 'select' | 'checkbox' | 'file' | 'date' | 'textarea' | 'url';
    required: boolean;
    options: string[];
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

// --- Icons Map ---
const typeIcons = {
    text: <AlignLeft className="h-4 w-4" />,
    number: <Hash className="h-4 w-4" />,
    select: <List className="h-4 w-4" />,
    checkbox: <CheckSquare className="h-4 w-4" />,
    file: <Upload className="h-4 w-4" />,
    date: <Calendar className="h-4 w-4" />,
    textarea: <AlignLeft className="h-4 w-4" />,
    url: <LinkIcon className="h-4 w-4" />,
};

const typeLabels = {
    text: 'Short Text',
    number: 'Number',
    select: 'Dropdown',
    checkbox: 'Multiple Choice',
    file: 'File Upload',
    date: 'Date',
    textarea: 'Long Text',
    url: 'URL',
};

// --- Left Sidebar Item (Structure) ---
function StructureItem({
    field,
    index,
    isSelected,
    onClick,
    onDelete
}: {
    field: FormFieldData;
    index: number;
    isSelected: boolean;
    onClick: () => void;
    onDelete: (e: React.MouseEvent) => void;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: field.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                "group flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors text-sm",
                isSelected ? "bg-gray-100 text-black font-medium" : "text-gray-600 hover:bg-gray-50",
                isDragging && "opacity-30"
            )}
            onClick={onClick}
        >
            <div className="flex items-center gap-3 flex-1 min-w-0">
                <div
                    {...attributes}
                    {...listeners}
                    className="text-gray-400 hover:text-black cursor-grab active:cursor-grabbing p-0.5 rounded"
                >
                    <GripVertical className="h-4 w-4" />
                </div>
                <div className="flex items-center justify-center h-6 w-6 rounded bg-white border shadow-sm text-xs font-medium text-gray-500">
                    {index + 1}
                </div>
                <span className="truncate flex-1">
                    {field.label || '...'}
                </span>
                {field.required && <span className="text-[10px] text-red-500 font-bold">*</span>}
            </div>

            <Button
                size="icon"
                variant="ghost"
                className={cn("h-6 w-6 text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100", isSelected && "opacity-100")}
                onClick={onDelete}
            >
                <Trash2 className="h-3 w-3" />
            </Button>
        </div>
    );
}

// --- Center Canvas Item (Visual Preview) ---
function CanvasPreview({
    field,
    index,
    updateField
}: {
    field: FormFieldData;
    index: number;
    updateField: (id: string, key: keyof FormFieldData, value: any) => void;
}) {
    // Auto-resize textarea logic could go here, simplified for now
    return (
        <div className="w-full max-w-2xl mx-auto p-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-4 text-gray-400 text-sm font-medium flex items-center gap-3">
                <span className="flex items-center justify-center h-7 w-7 rounded bg-black text-white text-sm font-bold shadow-sm">
                    {index + 1}
                </span>
                <span className="uppercase tracking-wider text-sm font-semibold text-gray-500">{typeLabels[field.type]}</span>
                {field.required && <Badge variant="destructive" className="text-[10px] h-5 px-1.5">Required</Badge>}
            </div>

            <div className="group relative">
                <input
                    value={field.label}
                    onChange={(e) => updateField(field.id, 'label', e.target.value)}
                    className="w-full text-4xl font-normal border-none !border-transparent !shadow-none p-0 h-auto focus:outline-none !outline-none focus:ring-0 !ring-0 bg-transparent transition-all placeholder:text-gray-300"
                    placeholder="Type your question here..."
                />
                <div className="h-0.5 w-full bg-blue-600 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left mt-1" />
            </div>

            <textarea
                value={field.description || ''}
                onChange={(e) => updateField(field.id, 'description', e.target.value)}
                className="w-full mt-6 text-gray-500 border-none !border-transparent !shadow-none p-0 h-auto focus:outline-none !outline-none focus:ring-0 !ring-0 resize-none min-h-[40px] text-xl bg-transparent transition-all"
                placeholder="Add a description (optional)"
            />

            <div className="mt-8">
                {/* --- Input Preview --- */}
                {field.type === 'text' && (
                    <Input disabled placeholder="Your answer goes here..." className="border-0 border-b rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12" />
                )}

                {field.type === 'number' && (
                    <Input disabled type="number" placeholder="0" className="border-0 border-b rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 w-32 h-12" />
                )}

                {(field.type === 'select' || field.type === 'checkbox') && (
                    <div className="space-y-3">
                        {field.options.map((opt, i) => (
                            <div key={i} className="group relative flex items-center gap-4 p-2 pl-3 pr-12 border border-blue-200 bg-blue-50/30 rounded-lg transition-all hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-sm">
                                <div className="flex items-center justify-center h-8 w-8 rounded bg-white border border-blue-200 text-sm font-bold text-blue-600 shadow-sm shrink-0">
                                    {String.fromCharCode(65 + i)}
                                </div>
                                <input
                                    value={opt}
                                    onChange={(e) => {
                                        const newOptions = [...field.options];
                                        newOptions[i] = e.target.value;
                                        updateField(field.id, 'options', newOptions);
                                    }}
                                    className="flex-1 bg-transparent border-none !border-transparent !shadow-none focus:outline-none !outline-none focus:ring-0 !ring-0 text-xl text-blue-900 font-medium h-10 px-0"
                                />
                                <button
                                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all text-white bg-blue-400 hover:bg-red-500 rounded-full p-1 shadow-md hover:scale-110"
                                    onClick={() => {
                                        const newOptions = field.options.filter((_, idx) => idx !== i);
                                        updateField(field.id, 'options', newOptions);
                                    }}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                                    </svg>
                                </button>
                            </div>
                        ))}

                        <button
                            className="text-blue-700 font-bold text-base hover:underline flex items-center gap-2 pl-1 mt-4 mb-4 transition-colors"
                            onClick={() => {
                                const newOptions = [...field.options, `Option ${field.options.length + 1}`];
                                updateField(field.id, 'options', newOptions);
                            }}
                        >
                            Add choice
                        </button>
                    </div>
                )}

                {field.type === 'file' && (
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center text-gray-400 bg-gray-50">
                        <Upload className="h-8 w-8 mb-2" />
                        <span>Max file size: 10MB</span>
                    </div>
                )}


                {field.type === 'url' && (
                    <div className="relative">
                        <LinkIcon className="absolute left-0 top-3 h-5 w-5 text-gray-400" />
                        <Input disabled type="url" placeholder="https://example.com" className="border-0 border-b rounded-none pl-8 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12" />
                    </div>
                )}

                {field.type === 'date' && (
                    <div className="relative">
                        <Calendar className="absolute left-0 top-3 h-5 w-5 text-gray-400" />
                        <Input disabled type="text" placeholder="Pick a date" className="border-0 border-b rounded-none pl-8 shadow-none focus-visible:ring-0 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 w-48 h-12" />
                    </div>
                )}

                {field.type === 'textarea' && (
                    <Textarea disabled placeholder="Long answer text..." className="border-0 border-b rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent text-xl placeholder:text-blue-200 text-blue-600 min-h-[100px] resize-none" />
                )}
            </div>
        </div >
    );
}

// --- Main Builder Component ---
export default function Builder({ auth, users, form, defaultName }: PageProps<{ users: User[], form?: any, defaultName?: string }>) {
    const isEditing = !!form;
    const [activeTab, setActiveTab] = useState<'build' | 'settings' | 'approvals'>('build');
    const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);

    // Initial Data Setup
    const initialFields: FormFieldData[] = form?.fields ? form.fields.map((f: any) => ({
        id: f.id ? f.id.toString() : `field-${Math.random().toString(36).substr(2, 9)}`,
        label: f.label,
        description: f.description,
        type: f.type,
        required: !!f.required,
        options: f.options || [],
    })) : [];

    // Ensure we map approval_type correctly
    const initialApprovalType = (form?.approval_type === 'parallel' || form?.approval_type === 'sequential')
        ? form.approval_type
        : 'sequential';

    const initialApprovers: ApproverData[] = form?.approvers ? form.approvers.map((a: any) => ({
        user_id: a.user_id,
        order: a.order,
    })) : [];

    const { data, setData, post, put, processing, errors } = useForm<FormData>({
        name: form?.name || defaultName || '',
        description: form?.description || '',
        approval_type: initialApprovalType,
        fields: initialFields,
        approvers: initialApprovers,
    });

    // --- Form Title Focus Logic ---
    const titleInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        // If it's a new form (or named "Untitled Form..."), focus the title input and select text
        if (data.name.startsWith('Untitled Form') && titleInputRef.current) {
            titleInputRef.current.focus();
            titleInputRef.current.select();
        }
    }, []); // Run once on mount

    // Select first field on load if exists
    useEffect(() => {
        if (data.fields.length > 0 && !selectedFieldId) {
            setSelectedFieldId(data.fields[0].id);
        }
    }, []);

    // Sensors for DnD
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragStart = (event: DragStartEvent) => setActiveId(event.active.id as string);

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (active.id !== over?.id) {
            const oldIndex = data.fields.findIndex((f) => f.id === active.id);
            const newIndex = data.fields.findIndex((f) => f.id === over?.id);
            setData('fields', arrayMove(data.fields, oldIndex, newIndex));
        }
        setActiveId(null);
    };

    const addField = (type: FormFieldData['type']) => {
        const newId = `field-${Math.random().toString(36).substr(2, 9)}`;
        const newField: FormFieldData = {
            id: newId,
            label: '',
            type,
            required: false,
            options: type === 'select' || type === 'checkbox' ? ['Option 1', 'Option 2'] : []
        };
        const newFields = [...data.fields, newField];
        setData('fields', newFields);
        setSelectedFieldId(newId);
    };

    const removeField = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const newFields = data.fields.filter(f => f.id !== id);
        setData('fields', newFields);
        if (selectedFieldId === id) {
            // Select the next available or none
            const index = data.fields.findIndex(f => f.id === id);
            if (newFields.length > 0) {
                // Try to select same index, or last one
                const nextId = newFields[Math.min(index, newFields.length - 1)].id;
                setSelectedFieldId(nextId);
            } else {
                setSelectedFieldId(null);
            }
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

    const selectedField = data.fields.find(f => f.id === selectedFieldId);
    const selectedIndex = data.fields.findIndex(f => f.id === selectedFieldId);

    // Approver Logic
    const addApprover = () => {
        const nextOrder = data.approval_type === 'sequential' ? data.approvers.length + 1 : 1;
        setData('approvers', [...data.approvers, { user_id: 0, order: nextOrder }]);
    };

    const removeApprover = (index: number) => {
        const newApprovers = [...data.approvers];
        newApprovers.splice(index, 1);
        if (data.approval_type === 'sequential') {
            newApprovers.forEach((app, idx) => app.order = idx + 1);
        }
        setData('approvers', newApprovers);
    };

    const updateApprover = (index: number, key: keyof ApproverData, value: any) => {
        const newApprovers = [...data.approvers];
        // @ts-ignore
        newApprovers[index][key] = value;
        setData('approvers', newApprovers);
    };

    const DRAFT_KEY = 'form-builder-draft';

    // Load draft on mount (only if creating new)
    useEffect(() => {
        if (!isEditing) {
            const savedData = localStorage.getItem(DRAFT_KEY);
            if (savedData) {
                try {
                    const parsed = JSON.parse(savedData);
                    // Merging saved data with default structure to avoid breaking if schema changes
                    setData(data => ({
                        ...data,
                        ...parsed,
                        // Ensure arrays are at least empty arrays if missing
                        fields: parsed.fields || [],
                        approvers: parsed.approvers || []
                    }));
                } catch (e) {
                    console.error("Failed to parse draft", e);
                }
            }
        }
    }, []);

    // Save draft on change
    useEffect(() => {
        if (!isEditing) {
            const dataToSave = {
                name: data.name,
                description: data.description,
                approval_type: data.approval_type,
                fields: data.fields,
                approvers: data.approvers
            };
            localStorage.setItem(DRAFT_KEY, JSON.stringify(dataToSave));
        }
    }, [data, isEditing]);

    // Unsaved changes guard
    const [showExitWarning, setShowExitWarning] = useState(false);

    const [pendingUrl, setPendingUrl] = useState<string | null>(null);
    const isConfirmedRef = useRef(false);

    useEffect(() => {
        if (isEditing) return;

        // 1. Intercept Inertia Visits (Links, router.visit)
        const removeInertiaListener = router.on('before', (event) => {
            const visit = event.detail.visit;

            // Ignore non-GET requests (like form submissions/publish)
            if (visit.method.toLowerCase() !== 'get') return;

            // If explicitly confirmed, allow navigation
            if (isConfirmedRef.current) {
                isConfirmedRef.current = false;
                return;
            }

            event.preventDefault();

            // Use setTimeout to allow previous events to clear
            setTimeout(() => {
                setPendingUrl(visit.url.href || visit.url.toString());
                setShowExitWarning(true);
            }, 10);
        });

        // 2. Intercept History Navigation (Browser Back)
        const handlePopState = (event: PopStateEvent) => {
            if (isConfirmedRef.current) {
                isConfirmedRef.current = false;
                return;
            }

            // Prevent navigation by pushing current state back
            window.history.pushState(null, '', window.location.href);

            setPendingUrl('BACK');
            setShowExitWarning(true);
        };

        // Push initial state to ensure we have something to pop
        window.history.pushState(null, '', window.location.href);
        window.addEventListener('popstate', handlePopState);

        return () => {
            removeInertiaListener();
            window.removeEventListener('popstate', handlePopState);
        };
    }, [isEditing]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const handleErrors = (errors: any) => {
            const errorMessages = Object.keys(errors).map(key => {
                if (key.startsWith('fields.')) {
                    const parts = key.split('.');
                    const index = parseInt(parts[1]) + 1;
                    const field = parts[2];
                    if (field === 'label') return `Question ${index} is missing a question text`;
                    if (field === 'type') return `Question ${index} has an invalid type`;
                    if (field === 'options') return `Question ${index} needs at least one option`;
                }
                if (key.startsWith('approvers.')) {
                    if (key.includes('user_id')) return `Please select a user for all approval steps`;
                }
                if (key === 'approvers') return 'At least one approver is required';
                if (key === 'fields') return 'At least one question is required';
                return errors[key];
            });

            // Remove duplicates
            const uniqueErrors = [...new Set(errorMessages)];

            if (uniqueErrors.length > 0) {
                // Use a custom toast with a list
                toast.error(
                    <div className="space-y-2">
                        <p className="font-bold">Validation Failed</p>
                        <ul className="list-disc list-inside text-sm space-y-1">
                            {uniqueErrors.map((err, i) => (
                                <li key={i}>{err}</li>
                            ))}
                        </ul>
                    </div>,
                    { duration: 5000 }
                );
            } else {
                toast.error("Please check the form for errors.");
            }
        };

        const options = {
            onSuccess: () => {
                if (!isEditing) {
                    localStorage.removeItem(DRAFT_KEY);
                }
                // Toast is handled by AuthenticatedLayout from flash message
            },
            onError: handleErrors
        };

        if (isEditing) {
            put(route('admin.forms.update', form.id), options);
        } else {
            post(route('admin.forms.store'), options);
        }
    };

    return (
        <AuthenticatedLayout
            header={false}
            noPadding={true}
            showSidebar={false}
        >
            <Head title={isEditing ? 'Edit Form' : 'Create Form'} />

            {/* Main Layout Container */}
            <div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
                {/* --- Header --- */}
                <header className="flex items-center justify-between px-4 py-2 bg-white border-b shrink-0 z-20 h-14">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" asChild className="text-gray-500 hidden sm:flex">
                                <Link href={route('admin.forms.index')}>&larr;</Link>
                            </Button>
                            <div className="flex flex-col">
                                <Input
                                    ref={titleInputRef}
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="h-7 border-none shadow-none text-sm font-semibold p-0 focus-visible:ring-0 bg-transparent w-48"
                                    placeholder="Untitled Form"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex bg-gray-100/50 p-1 rounded-lg border">
                        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="w-auto">
                            <TabsList className="bg-transparent h-8 p-0 gap-1">
                                <TabsTrigger value="build" className="h-7 px-3 text-xs rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">Create</TabsTrigger>
                                <TabsTrigger value="approvals" className="h-7 px-3 text-xs rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">Connect (Approvals)</TabsTrigger>
                                <TabsTrigger value="settings" className="h-7 px-3 text-xs rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">Settings</TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button onClick={submit} disabled={processing} size="sm" className="bg-black text-white hover:bg-gray-800 rounded-lg px-4 h-8 text-xs font-medium">
                            {isEditing ? 'Publish Changes' : 'Publish'}
                        </Button>
                    </div>
                </header>

                {/* --- Body --- */}
                <div className="flex-1 flex overflow-hidden">
                    {activeTab === 'build' ? (
                        <>
                            {/* --- LEFT: Structure Sidebar --- */}
                            <div className="w-[260px] flex flex-col bg-white border-r shrink-0 z-10">
                                <div className="p-3 border-b flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Questions</span>
                                    <DropdownMenuAdd addField={addField} />
                                </div>
                                <ScrollArea className="flex-1">
                                    <div className="p-2 space-y-1">
                                        <DndContext
                                            sensors={sensors}
                                            collisionDetection={closestCenter}
                                            onDragStart={handleDragStart}
                                            onDragEnd={handleDragEnd}
                                        >
                                            <SortableContext
                                                items={data.fields.map(f => f.id)}
                                                strategy={verticalListSortingStrategy}
                                            >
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
                                            </SortableContext>
                                        </DndContext>
                                        {data.fields.length === 0 && (
                                            <div className="text-center py-8 text-xs text-gray-400">
                                                No questions yet.
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                                <div className="p-3 border-t bg-gray-50/50">
                                    <div className="flex items-center gap-2 justify-center text-xs text-gray-400">
                                        <CornerDownRight className="h-3 w-3" />
                                        Endings (Coming Soon)
                                    </div>
                                </div>
                            </div>

                            {/* --- CENTER: Canvas --- */}
                            <div className="flex-1 bg-gray-50 flex items-center justify-center p-8 overflow-y-auto">
                                {selectedField ? (
                                    <CanvasPreview
                                        field={selectedField}
                                        index={selectedIndex}
                                        updateField={updateField}
                                    />
                                ) : (
                                    <div className="text-center text-gray-400">
                                        <div className="bg-white p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-sm">
                                            <Copy className="h-6 w-6 text-gray-300" />
                                        </div>
                                        <p>Select a question to edit</p>
                                    </div>
                                )}
                            </div>

                            {/* --- RIGHT: Properties Sidebar --- */}
                            <div className="w-[320px] bg-white border-l flex flex-col shrink-0 z-10">
                                {selectedField ? (
                                    <>
                                        <Tabs defaultValue="question" className="flex-1 flex flex-col">
                                            <div className="px-4 pt-3 border-b">
                                                <TabsList className="w-full justify-start h-9 bg-transparent p-0 gap-4 border-b-0 -mb-px">
                                                    <TabsTrigger value="question" className="rounded-none border-b-2 border-transparent data-[state=active]:border-black !bg-transparent !shadow-none px-0 pb-2 transition-colors hover:text-black data-[state=active]:text-black">Question</TabsTrigger>
                                                    <TabsTrigger value="design" className="rounded-none border-b-2 border-transparent data-[state=active]:border-black !bg-transparent !shadow-none px-0 pb-2 transition-colors hover:text-black data-[state=active]:text-black">Design</TabsTrigger>
                                                    <TabsTrigger value="logic" className="rounded-none border-b-2 border-transparent data-[state=active]:border-black !bg-transparent !shadow-none px-0 pb-2 transition-colors hover:text-black data-[state=active]:text-black">Logic</TabsTrigger>
                                                </TabsList>
                                            </div>

                                            <ScrollArea className="flex-1">
                                                <div className="p-5 space-y-6">
                                                    <TabsContent value="question" className="mt-0 space-y-6 outline-none">
                                                        {/* Type Selector */}
                                                        <div className="space-y-3">
                                                            <Label>Type</Label>
                                                            <div className="grid grid-cols-1 gap-2">
                                                                <Select
                                                                    value={selectedField.type}
                                                                    onValueChange={(val: any) => updateField(selectedField.id, 'type', val)}
                                                                >
                                                                    <SelectTrigger className="w-full">
                                                                        <div className="flex items-center gap-2">
                                                                            {typeIcons[selectedField.type]}
                                                                            <span>{typeLabels[selectedField.type]}</span>
                                                                        </div>
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {Object.keys(typeIcons).map((key) => (
                                                                            <SelectItem key={key} value={key}>
                                                                                <div className="flex items-center gap-2">
                                                                                    {typeIcons[key as keyof typeof typeIcons]}
                                                                                    <span>{typeLabels[key as keyof typeof typeLabels]}</span>
                                                                                </div>
                                                                            </SelectItem>
                                                                        ))}
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                        </div>

                                                        {/* Settings */}
                                                        <div className="space-y-4">
                                                            <div className="font-medium text-sm border-b pb-2">Settings</div>

                                                            <div className="flex items-center justify-between">
                                                                <Label htmlFor="req-toggle" className="font-normal text-gray-600">Required</Label>
                                                                <Switch
                                                                    id="req-toggle"
                                                                    checked={selectedField.required}
                                                                    onCheckedChange={(c) => updateField(selectedField.id, 'required', c)}
                                                                />
                                                            </div>

                                                            {(selectedField.type === 'select' || selectedField.type === 'checkbox') && (
                                                                <div className="space-y-3 pt-2">
                                                                    <Label>Options</Label>
                                                                    <Textarea
                                                                        value={selectedField.options.join('\n')}
                                                                        onChange={(e) => updateField(selectedField.id, 'options', e.target.value.split('\n'))}
                                                                        placeholder="One option per line"
                                                                        className="min-h-[120px] font-mono text-sm"
                                                                    />
                                                                    <p className="text-xs text-gray-400">Enter each option on a new line.</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </TabsContent>
                                                    <TabsContent value="design" className="mt-0 text-center text-gray-400 py-10">
                                                        <div className="text-sm">Layout options coming soon</div>
                                                    </TabsContent>
                                                    <TabsContent value="logic" className="mt-0 text-center text-gray-400 py-10">
                                                        <div className="text-sm">Logic rules coming soon</div>
                                                    </TabsContent>
                                                </div>
                                            </ScrollArea>
                                        </Tabs>
                                    </>
                                ) : (
                                    <div className="flex-1 flex items-center justify-center text-gray-400 text-sm p-8 text-center">
                                        Select a question to edit its properties
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        // Fallback for other tabs (Approvals, Settings)
                        <div className="flex-1 w-full flex items-center justify-center bg-gray-50">
                            {activeTab === 'settings' && (
                                <Card className="w-full max-w-2xl">
                                    <CardHeader>
                                        <CardTitle>Form Settings</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Form Name</Label>
                                            <Input value={data.name} onChange={e => setData('name', e.target.value)} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Description</Label>
                                            <Textarea value={data.description} onChange={e => setData('description', e.target.value)} />
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            {activeTab === 'approvals' && (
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
                                                        value={data.approval_type}
                                                        onValueChange={(val: any) => setData('approval_type', val)}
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
                                            {data.approvers.length === 0 ? (
                                                <div className="p-8 text-center text-gray-400 text-sm">
                                                    No approvers added yet.
                                                </div>
                                            ) : (
                                                <div className="divide-y">
                                                    {data.approvers.map((approver, index) => (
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
        </AuthenticatedLayout>
    );
}

function DropdownMenuAdd({ addField }: { addField: (t: any) => void }) {
    const [open, setOpen] = useState(false);

    const questionTypes = [
        {
            type: 'text',
            label: 'Short Text',
            icon: Type,
            description: 'Simple text input for short answers'
        },
        {
            type: 'textarea',
            label: 'Long Text',
            icon: AlignLeft,
            description: 'Multi-line text area for longer responses'
        },
        {
            type: 'number',
            label: 'Number',
            icon: Hash,
            description: 'Input restricted to numerical values'
        },
        {
            type: 'select',
            label: 'Dropdown',
            icon: List,
            description: 'Select one option from a list'
        },
        {
            type: 'checkbox',
            label: 'Checkbox',
            icon: CheckSquare,
            description: 'Select multiple options'
        },
        {
            type: 'date',
            label: 'Date',
            icon: Calendar,
            description: 'Date picker'
        },
        {
            type: 'file',
            label: 'File Upload',
            icon: Upload,
            description: 'Allow users to upload files'
        },
        {
            type: 'url',
            label: 'URL',
            icon: LinkIcon,
            description: 'Validate input as a website link'
        }
    ];

    const handleSelectValue = (type: string) => {
        addField(type);
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                    <Plus className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Select Question Type</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 py-4">
                    {questionTypes.map((item) => (
                        <button
                            key={item.type}
                            onClick={() => handleSelectValue(item.type)}
                            className="flex items-start gap-4 p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all text-left group"
                        >
                            <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-white transition-colors">
                                <item.icon className="h-5 w-5 text-gray-600 group-hover:text-blue-600" />
                            </div>
                            <div>
                                <h4 className="font-medium text-gray-900 group-hover:text-blue-700">
                                    {item.label}
                                </h4>
                                <p className="text-xs text-gray-500 mt-1">
                                    {item.description}
                                </p>
                            </div>
                        </button>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
