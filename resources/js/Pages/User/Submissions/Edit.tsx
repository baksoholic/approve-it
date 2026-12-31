import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { FormEventHandler, useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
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

import { FormWithFields, Submission } from '@/types/forms';
import { FormHeader } from '../Forms/Partials/FormHeader';
import { FormNavigation } from '../Forms/Partials/FormNavigation';
import { QuestionRenderer } from '../Forms/Partials/QuestionRenderer';

interface Props extends PageProps {
    form: FormWithFields;
    submission: Submission;
    initialValues: Record<string, any>;
}

export default function Edit({ auth, form, submission, initialValues }: Props) {
    // Inject Subject Field
    const subjectField: any = {
        id: -1,
        name: 'subject',
        label: 'Subject / Perihal',
        description: 'Primary subject of this document (e.g. "Cuti Tahunan", "Pengajuan Dana")',
        type: 'text',
        required: true,
        options: [],
        order: -9999,
        minLength: 5,
        maxLength: 255,
    };

    const sortedFields = [subjectField, ...[...form.fields].sort((a, b) => a.order - b.order)];

    const [currentStep, setCurrentStep] = useState(0);
    const totalSteps = sortedFields.length;
    const currentField = sortedFields[currentStep];

    const [isTransitioning, setIsTransitioning] = useState(false);
    const [showExitWarning, setShowExitWarning] = useState(false);
    const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

    // Initial Data Construction
    const buildInitialData = () => {
        const data: Record<string, any> = {
            _method: 'PUT',
            subject: submission.subject,
            fields: { ...initialValues },
        };

        // Ensure checkboxes are arrays and missing values default cleanly
        sortedFields.forEach(field => {
            if (field.name !== 'subject') {
                if (field.type === 'checkbox') {
                    const currentVal = data.fields[field.name];
                    if (!currentVal) {
                        data.fields[field.name] = [];
                    } else if (typeof currentVal === 'string') {
                        try {
                            const parsed = JSON.parse(currentVal);
                            data.fields[field.name] = Array.isArray(parsed) ? parsed : [];
                        } catch {
                            data.fields[field.name] = [];
                        }
                    }
                }
                if (data.fields[field.name] === undefined || data.fields[field.name] === null) {
                    data.fields[field.name] = '';
                }
            }
        });
        return data;
    };

    const { data, setData, post, processing, errors, isDirty, transform } = useForm(buildInitialData());

    // Navigation Protection
    const stateRef = useRef({ isDirty, processing });
    useEffect(() => {
        stateRef.current = { isDirty, processing };
    }, [isDirty, processing]);

    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (stateRef.current.isDirty && !stateRef.current.processing) {
                e.preventDefault();
                e.returnValue = '';
                return '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        const removeRouterListener = router.on('before', (event) => {
            const visit = event.detail.visit;
            if (visit.method.toLowerCase() !== 'get') return;

            if (stateRef.current.isDirty && !stateRef.current.processing) {
                event.preventDefault();
                const url = visit.url.href;
                setPendingNavigation(url);
                setShowExitWarning(true);
                return false;
            }
        });

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            removeRouterListener();
        };
    }, []);

    const handleConfirmExit = () => {
        if (pendingNavigation) {
            window.location.href = pendingNavigation;
        } else {
            window.history.back();
        }
    };

    const handleBackClick = () => {
        if (isDirty) {
            setPendingNavigation(null);
            setShowExitWarning(true);
        } else {
            window.history.back();
        }
    };

    const getFieldValue = (fieldName: string) => {
        if (fieldName === 'subject') return data.subject;
        return data.fields[fieldName];
    };

    const setFieldValue = (fieldName: string, value: any) => {
        if (fieldName === 'subject') {
            setData('subject', value);
        } else {
            setData('fields', {
                ...data.fields,
                [fieldName]: value,
            });
        }
    };

    const isFailedFileValue = (val: unknown): boolean => {
        if (!val || val instanceof File) return false;
        if (typeof val === 'object') {
            return (val as Record<string, unknown>).status === 'failed';
        }
        if (typeof val === 'string') {
            try {
                const parsed = JSON.parse(val);
                return parsed && typeof parsed === 'object' && parsed.status === 'failed';
            } catch {
                return false;
            }
        }
        return false;
    };

    const validateCurrentField = () => {
        const value = getFieldValue(currentField.name);

        // Required check
        if (currentField.required) {
            const isFailedFile = currentField.type === 'file' && isFailedFileValue(value);
            const isEmpty = !value ||
                (Array.isArray(value) && value.length === 0) ||
                (currentField.type === 'email' && value === '@') ||
                // File check: Must be File OR valid existing file metadata (not failed)
                (currentField.type === 'file' && !(value instanceof File) && (!value || isFailedFile)) ||
                (currentField.type === 'datetime' && typeof value === 'string' && value.replace(/[- :]/g, '') === '');

            if (isEmpty) {
                toast.error(isFailedFile ? 'Previous file upload failed. Please upload a new file.' : 'This field is required');
                return false;
            }
        }

        // Multiple Select Limits Check (Reuse logic)
        if (currentField.type === 'checkbox' && currentField.multipleSelection && Array.isArray(value)) {
            const count = value.length;
            if (currentField.selectionType === 'exact' && currentField.exactNumber) {
                if (count !== currentField.exactNumber) {
                    toast.error(`Please select exactly ${currentField.exactNumber} options`);
                    return false;
                }
            }
            if (currentField.selectionType === 'range') {
                if (currentField.rangeMin && count < currentField.rangeMin) {
                    toast.error(`Please select at least ${currentField.rangeMin} options`);
                    return false;
                }
                if (currentField.rangeMax && count > currentField.rangeMax) {
                    toast.error(`Please select at most ${currentField.rangeMax} options`);
                    return false;
                }
            }
        }

        // Text Length Check
        if ((currentField.type === 'text' || currentField.type === 'textarea') && typeof value === 'string') {
            if (currentField.minLength && value.length < currentField.minLength) {
                toast.error(`Minimum ${currentField.minLength} characters required`);
                return false;
            }
            if (currentField.maxLength && value.length > currentField.maxLength) {
                toast.error(`Maximum ${currentField.maxLength} characters allowed`);
                return false;
            }
        }

        // Number Value Check
        if (currentField.type === 'number' && value !== '') {
            const num = parseFloat(value as string);
            if (currentField.minNumber !== undefined && num < currentField.minNumber) {
                toast.error(`Minimum value is ${currentField.minNumber}`);
                return false;
            }
            if (currentField.maxNumber !== undefined && num > currentField.maxNumber) {
                toast.error(`Maximum value is ${currentField.maxNumber}`);
                return false;
            }
        }

        // Email Format Check
        if (currentField.type === 'email' && value !== '' && value !== '@') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value as string)) {
                toast.error('Please enter a valid email address');
                return false;
            }
        }

        // Phone Format Check
        if (currentField.type === 'phone' && value !== '') {
            const phoneParts = (value as string).split(' ');
            const code = phoneParts[0];
            const number = (phoneParts[1] || '').replace(/-/g, '');

            const codeRegex = /^\+\d{1,4}$/;
            const numberRegex = /^\d{6,15}$/;

            if (!codeRegex.test(code)) {
                toast.error('Please enter a valid country code (e.g. +62)');
                return false;
            }
            if (!numberRegex.test(number)) {
                toast.error('Please enter a valid phone number (6-15 digits)');
                return false;
            }
        }

        return true;
    };

    const handleNext = () => {
        if (isTransitioning) return;
        if (!validateCurrentField()) return;

        if (currentStep < totalSteps - 1) {
            setIsTransitioning(true);
            setCurrentStep(currentStep + 1);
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

    const submitUpdate = () => {
        // Strip file fields that still hold legacy/existing metadata strings so only newly selected File objects are uploaded
        transform((formData) => {
            const filteredFields: Record<string, any> = { ...formData.fields };
            sortedFields.forEach((field) => {
                if (field.type === 'file' && !(filteredFields[field.name] instanceof File)) {
                    delete filteredFields[field.name];
                }
            });

            return {
                ...formData,
                fields: filteredFields,
            };
        });

        post(route('submissions.update', submission.id), {
            forceFormData: true,
            onError: (serverErrors) => {
                const firstErrorIndex = sortedFields.findIndex((field) => {
                    const key = field.name === 'subject' ? 'subject' : `fields.${field.name}`;
                    return Boolean(serverErrors[key]);
                });

                if (firstErrorIndex !== -1) {
                    setCurrentStep(firstErrorIndex);
                }

                const firstMessage = Object.values(serverErrors)[0];
                toast.error(typeof firstMessage === 'string' ? firstMessage : 'Failed to update submission. Please check your inputs.');
            },
        });
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (isLastStep) {
                if (!validateCurrentField()) return;
                submitUpdate();
            } else {
                handleNext();
            }
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (isTransitioning) return;
        if (!validateCurrentField()) return;
        submitUpdate();
    };

    const isLastStep = currentStep === totalSteps - 1;
    const currentFieldError = currentField.name === 'subject'
        ? errors.subject
        : errors[`fields.${currentField?.name}` as keyof typeof errors];

    return (
        <AuthenticatedLayout header={false} showSidebar={false} noPadding={true} contentScrollable={false}>
            <Head title={`Edit - ${form.name}`} />

            <AlertDialog open={showExitWarning} onOpenChange={setShowExitWarning}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure you want to leave?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Your changes will be lost if you leave this page without submitting.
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

            <div className="fixed top-0 left-0 right-0 h-1 bg-gray-100 z-50">
                <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                />
            </div>

            <div className="h-full bg-white flex flex-col min-h-0">
                <FormHeader form={form} onBack={handleBackClick} />

                <form onSubmit={submit} onKeyDown={handleKeyDown} className="flex-1 flex flex-col min-h-0">
                    <div className="flex-1 flex flex-col items-center p-8 pb-30 overflow-y-auto min-h-0">
                        {currentField && (
                            <QuestionRenderer
                                field={currentField}
                                stepNumber={currentStep + 1}
                                value={getFieldValue(currentField.name)}
                                error={currentFieldError}
                                onChange={(val) => setFieldValue(currentField.name, val)}
                                submissionId={submission.id}
                            // We don't have exact valueId map here easily, but FileUploadField handles existing via `value` string/obj
                            />
                        )}
                    </div>

                    <FormNavigation
                        currentStep={currentStep}
                        totalSteps={totalSteps}
                        isLastStep={isLastStep}
                        processing={processing}
                        onPrev={handlePrev}
                        onNext={handleNext}
                        submitLabel="Update Submission"
                    />
                </form>
            </div >
        </AuthenticatedLayout >
    );
}
