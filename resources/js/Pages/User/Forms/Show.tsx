import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { FormEventHandler, useState, useEffect } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { Badge } from '@/Components/ui/badge';
import { toast } from 'sonner';
import {
    AlignLeft,
    CheckSquare,
    Upload,
    Hash,
    List,
    Calendar,
    Link as LinkIcon,
    ArrowRight,
    Check,
    ArrowLeft,
} from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/Components/ui/alert-dialog';

interface FormField {
    id: number;
    name: string;
    label: string;
    description?: string;
    type: 'text' | 'number' | 'select' | 'checkbox' | 'file' | 'date' | 'textarea' | 'url';
    required: boolean;
    options: string[];
    order: number;
}

interface Form {
    id: number;
    name: string;
    description?: string;
    fields: FormField[];
}

interface Props extends PageProps {
    form: Form;
}

const typeLabels: Record<string, string> = {
    text: 'Short Text',
    number: 'Number',
    select: 'Dropdown',
    checkbox: 'Multiple Choice',
    file: 'File Upload',
    date: 'Date',
    textarea: 'Long Text',
    url: 'URL',
};

export default function Show({ auth, form }: Props) {
    // Sort fields by order to ensure correct sequence
    const sortedFields = [...form.fields].sort((a, b) => a.order - b.order);

    const [currentStep, setCurrentStep] = useState(0);
    const totalSteps = sortedFields.length;
    const currentField = sortedFields[currentStep];

    // Prevent race condition between step change and submit
    const [isTransitioning, setIsTransitioning] = useState(false);

    // Exit confirmation state
    const [showExitWarning, setShowExitWarning] = useState(false);
    const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

    // Build initial form data with nested structure for Laravel
    const initialFields: Record<string, string | string[] | File | null> = {};
    sortedFields.forEach((field) => {
        if (field.type === 'checkbox') {
            initialFields[field.name] = [];
        } else {
            initialFields[field.name] = '';
        }
    });

    const { data, setData, post, processing, errors, transform, isDirty } = useForm({
        fields: initialFields,
    });

    // Navigation Protection
    useEffect(() => {
        // Handle browser beforeunload (refresh/close)
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty) {
                e.preventDefault();
                e.returnValue = ''; // Required for Chrome
                return '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        // Handle Inertia navigation
        const removeRouterListener = router.on('before', (event) => {
            if (isDirty) {
                event.preventDefault();

                // Store destination and show modal
                const url = (event.detail.visit as any).url;
                setPendingNavigation(url);
                setShowExitWarning(true);
                return false;
            }
        });

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            removeRouterListener();
        };
    }, [isDirty]);

    const handleConfirmExit = () => {
        if (pendingNavigation) {
            window.location.href = pendingNavigation;
        } else {
            window.history.back();
        }
    };

    const handleBackClick = () => {
        if (isDirty) {
            setPendingNavigation(null); // Null means normal back
            setShowExitWarning(true);
        } else {
            window.history.back();
        }
    };


    // Helper to get field value
    const getFieldValue = (fieldName: string) => {
        return data.fields[fieldName];
    };

    // Helper to set field value
    const setFieldValue = (fieldName: string, value: string | string[] | File | null) => {
        setData('fields', {
            ...data.fields,
            [fieldName]: value,
        });
    };

    const handleNext = () => {
        // Prevent double-click/race condition
        if (isTransitioning) return;

        // Validate current field
        const value = getFieldValue(currentField.name);

        if (currentField.required) {
            if (!value || (Array.isArray(value) && value.length === 0)) {
                toast.error('This field is required');
                return;
            }
        }

        if (currentStep < totalSteps - 1) {
            setIsTransitioning(true);
            setCurrentStep(currentStep + 1);
            // Reset transition lock after state update completes
            setTimeout(() => setIsTransitioning(false), 150);
        }
    };

    const handlePrev = () => {
        if (isTransitioning) return;
        if (currentStep > 0) {
            setIsTransitioning(true);
            setCurrentStep(currentStep - 1);
            setTimeout(() => setIsTransitioning(false), 150);
        }
    };

    const handleCheckboxChange = (option: string) => {
        const currentValues = (getFieldValue(currentField.name) || []) as string[];
        if (currentValues.includes(option)) {
            setFieldValue(currentField.name, currentValues.filter((v) => v !== option));
        } else {
            setFieldValue(currentField.name, [...currentValues, option]);
        }
    };

    // Prevent Enter key from auto-submitting - navigate to next step instead
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (isLastStep) {
                // On last step, validate and submit
                const value = getFieldValue(currentField.name);
                if (currentField.required && (!value || (Array.isArray(value) && value.length === 0))) {
                    toast.error('This field is required');
                    return;
                }
                post(route('forms.store', form.id), { forceFormData: true });
            } else {
                handleNext();
            }
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        // Prevent submission while transitioning between steps
        if (isTransitioning) return;

        // Validate current field before submit
        const value = getFieldValue(currentField.name);
        if (currentField.required && (!value || (Array.isArray(value) && value.length === 0))) {
            toast.error('This field is required');
            return;
        }

        post(route('forms.store', form.id), {
            forceFormData: true,
        });
    };

    const isLastStep = currentStep === totalSteps - 1;

    // Get error for current field
    const currentFieldError = errors[`fields.${currentField?.name}` as keyof typeof errors];

    return (
        <AuthenticatedLayout header={false} showSidebar={false} noPadding={true}>
            <Head title={form.name} />

            {/* Exit Warning Modal */}
            <AlertDialog open={showExitWarning} onOpenChange={setShowExitWarning}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure you want to leave?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Your answers will be lost if you leave this page without submitting.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setShowExitWarning(false)}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmExit} className="bg-red-600 hover:bg-red-700">
                            Leave
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Progress Bar */}
            <div className="fixed top-0 left-0 right-0 h-1 bg-gray-100 z-50">
                <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                />
            </div>

            <div className="h-screen bg-white flex flex-col">
                {/* Header */}
                <div className="border-b px-6 py-4 flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-full hover:bg-gray-100 -ml-2"
                        onClick={handleBackClick}
                    >
                        <ArrowLeft className="h-5 w-5 text-gray-500" />
                    </Button>
                    <div>
                        <h1 className="text-lg font-semibold text-gray-900">{form.name}</h1>
                        {form.description && (
                            <p className="text-sm text-gray-500 mt-1">{form.description}</p>
                        )}
                    </div>
                </div>

                {/* Form Content */}
                <form onSubmit={submit} onKeyDown={handleKeyDown} className="flex-1 flex flex-col">
                    <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
                        {currentField && (
                            <div className="w-full max-w-2xl mx-auto p-12">
                                {/* Question Number & Type */}
                                <div className="mb-4 text-gray-400 text-sm font-medium flex items-center gap-3">
                                    <span className="flex items-center justify-center h-7 w-7 rounded bg-black text-white text-sm font-bold shadow-sm">
                                        {currentStep + 1}
                                    </span>
                                    <span className="uppercase tracking-wider text-sm font-semibold text-gray-500">
                                        {typeLabels[currentField.type]}
                                    </span>
                                    {currentField.required && (
                                        <Badge variant="destructive" className="text-[10px] h-5 px-1.5">
                                            Required
                                        </Badge>
                                    )}
                                </div>

                                {/* Question Label */}
                                <div className="group relative">
                                    <h2 className="text-4xl font-normal text-gray-900">
                                        {currentField.label}
                                    </h2>
                                </div>

                                {/* Description */}
                                {currentField.description && (
                                    <p className="mt-6 text-gray-500 text-xl">
                                        {currentField.description}
                                    </p>
                                )}

                                {/* Input Field */}
                                <div className="mt-8">
                                    {currentField.type === 'text' && (
                                        <Input
                                            value={(getFieldValue(currentField.name) as string) || ''}
                                            onChange={(e) =>
                                                setFieldValue(currentField.name, e.target.value)
                                            }
                                            placeholder="Type your answer here..."
                                            className="border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 focus-visible:border-blue-600 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12 transition-colors"

                                        />
                                    )}

                                    {currentField.type === 'number' && (
                                        <Input
                                            type="number"
                                            value={(getFieldValue(currentField.name) as string) || ''}
                                            onChange={(e) =>
                                                setFieldValue(currentField.name, e.target.value)
                                            }
                                            placeholder="0"
                                            className="border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 focus-visible:border-blue-600 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 w-32 h-12 transition-colors"

                                        />
                                    )}

                                    {currentField.type === 'textarea' && (
                                        <Textarea
                                            value={(getFieldValue(currentField.name) as string) || ''}
                                            onChange={(e) =>
                                                setFieldValue(currentField.name, e.target.value)
                                            }
                                            placeholder="Type your answer here..."
                                            className="border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 focus-visible:border-blue-600 bg-transparent text-xl placeholder:text-blue-200 text-blue-600 min-h-[100px] resize-none transition-colors"

                                        />
                                    )}

                                    {currentField.type === 'url' && (
                                        <div className="relative">
                                            <LinkIcon className="absolute left-0 top-3 h-5 w-5 text-gray-400" />
                                            <Input
                                                type="url"
                                                value={(getFieldValue(currentField.name) as string) || ''}
                                                onChange={(e) =>
                                                    setFieldValue(currentField.name, e.target.value)
                                                }
                                                placeholder="https://example.com"
                                                className="border-0 border-b-2 border-gray-200 rounded-none pl-8 shadow-none focus-visible:ring-0 focus-visible:border-blue-600 bg-transparent text-2xl placeholder:text-blue-200 text-blue-600 h-12 transition-colors"

                                            />
                                        </div>
                                    )}

                                    {currentField.type === 'date' && (
                                        <div className="relative">
                                            <Calendar className="absolute left-0 top-3 h-5 w-5 text-gray-400" />
                                            <Input
                                                type="date"
                                                value={(getFieldValue(currentField.name) as string) || ''}
                                                onChange={(e) =>
                                                    setFieldValue(currentField.name, e.target.value)
                                                }
                                                className="border-0 border-b-2 border-gray-200 rounded-none pl-8 shadow-none focus-visible:ring-0 focus-visible:border-blue-600 bg-transparent text-2xl text-blue-600 w-48 h-12 transition-colors"

                                            />
                                        </div>
                                    )}

                                    {currentField.type === 'select' && (
                                        <div className="space-y-3">
                                            {currentField.options.map((opt, i) => (
                                                <button
                                                    key={i}
                                                    type="button"
                                                    onClick={() =>
                                                        setFieldValue(currentField.name, opt)
                                                    }
                                                    className={`group relative flex items-center gap-4 w-full p-3 pl-4 pr-12 border-2 rounded-lg transition-all text-left ${getFieldValue(currentField.name) === opt
                                                        ? 'border-blue-500 bg-blue-50 shadow-sm'
                                                        : 'border-blue-200 bg-blue-50/30 hover:border-blue-300 hover:bg-blue-50/50'
                                                        }`}
                                                >
                                                    <div
                                                        className={`flex items-center justify-center h-8 w-8 rounded border-2 text-sm font-bold shadow-sm shrink-0 transition-colors ${getFieldValue(currentField.name) === opt
                                                            ? 'bg-blue-600 border-blue-600 text-white'
                                                            : 'bg-white border-blue-200 text-blue-600'
                                                            }`}
                                                    >
                                                        {getFieldValue(currentField.name) === opt ? (
                                                            <Check className="h-4 w-4" />
                                                        ) : (
                                                            String.fromCharCode(65 + i)
                                                        )}
                                                    </div>
                                                    <span className="text-xl text-blue-900 font-medium">
                                                        {opt}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {currentField.type === 'checkbox' && (
                                        <div className="space-y-3">
                                            {currentField.options.map((opt, i) => {
                                                const values = (getFieldValue(currentField.name) || []) as string[];
                                                const isChecked = values.includes(opt);
                                                return (
                                                    <button
                                                        key={i}
                                                        type="button"
                                                        onClick={() => handleCheckboxChange(opt)}
                                                        className={`group relative flex items-center gap-4 w-full p-3 pl-4 pr-12 border-2 rounded-lg transition-all text-left ${isChecked
                                                            ? 'border-blue-500 bg-blue-50 shadow-sm'
                                                            : 'border-blue-200 bg-blue-50/30 hover:border-blue-300 hover:bg-blue-50/50'
                                                            }`}
                                                    >
                                                        <div
                                                            className={`flex items-center justify-center h-8 w-8 rounded border-2 text-sm font-bold shadow-sm shrink-0 transition-colors ${isChecked
                                                                ? 'bg-blue-600 border-blue-600 text-white'
                                                                : 'bg-white border-blue-200 text-blue-600'
                                                                }`}
                                                        >
                                                            {isChecked ? (
                                                                <Check className="h-4 w-4" />
                                                            ) : (
                                                                String.fromCharCode(65 + i)
                                                            )}
                                                        </div>
                                                        <span className="text-xl text-blue-900 font-medium">
                                                            {opt}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {currentField.type === 'file' && (
                                        <div
                                            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-gray-400 transition-colors cursor-pointer ${getFieldValue(currentField.name)
                                                ? 'border-green-400 bg-green-50'
                                                : 'border-gray-200 bg-gray-50 hover:border-blue-400 hover:bg-blue-50/30'
                                                }`}
                                            onClick={() =>
                                                document
                                                    .getElementById(`file-${currentField.id}`)
                                                    ?.click()
                                            }
                                        >
                                            <input
                                                id={`file-${currentField.id}`}
                                                type="file"
                                                className="hidden"
                                                onChange={(e) => {
                                                    if (e.target.files?.[0]) {
                                                        setFieldValue(
                                                            currentField.name,
                                                            e.target.files[0]
                                                        );
                                                    }
                                                }}
                                            />
                                            {getFieldValue(currentField.name) ? (
                                                <>
                                                    <Check className="h-8 w-8 mb-2 text-green-500" />
                                                    <span className="text-green-700 font-medium">
                                                        {(getFieldValue(currentField.name) as File).name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="mt-2 text-sm text-blue-600 hover:underline"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setFieldValue(currentField.name, null);
                                                        }}
                                                    >
                                                        Remove
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="h-8 w-8 mb-2" />
                                                    <span>Click to upload or drag and drop</span>
                                                    <span className="text-xs mt-1">Max file size: 10MB</span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Error Message */}
                                {currentFieldError && (
                                    <p className="mt-4 text-red-500 text-sm">
                                        {currentFieldError}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Footer Navigation */}
                    <div className="border-t px-6 py-4 flex items-center justify-between bg-white">
                        <div className="text-sm text-gray-500">
                            {currentStep + 1} of {totalSteps}
                        </div>
                        <div className="flex items-center gap-3">
                            {currentStep > 0 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handlePrev}
                                >
                                    Back
                                </Button>
                            )}
                            {isLastStep ? (
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    {processing ? 'Submitting...' : 'Submit'}
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    onClick={handleNext}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    OK <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
