import { useState } from 'react';
import { FormFieldData } from '@/types/form-builder';
import { QuestionRenderer } from '@/Pages/User/Forms/Partials/QuestionRenderer';
import { FormNavigation } from '@/Pages/User/Forms/Partials/FormNavigation';
import { Button } from '@/Components/ui/button';
import { toast } from 'sonner';
import { FormField } from '@/types/forms';

interface Props {
    fields: FormFieldData[];
    formName: string;
    formDescription: string;
}

export function FormPreview({ fields, formName, formDescription }: Props) {
    const [currentStep, setCurrentStep] = useState(0);
    const [previewValues, setPreviewValues] = useState<Record<string, any>>({});
    const [isTransitioning, setIsTransitioning] = useState(false);

    // If no fields, show empty state
    if (!fields || fields.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <p>No questions added yet.</p>
                <p className="text-sm">Go to "Build" tab to add questions.</p>
            </div>
        );
    }

    const totalSteps = fields.length;
    const currentField = fields[currentStep];

    // Dummy navigation handlers (simplified logic from Show.tsx)
    const handleNext = () => {
        if (isTransitioning) return;

        // Basic required check simulation
        const val = previewValues[currentField.id];
        if (currentField.required && (!val || (Array.isArray(val) && val.length === 0))) {
            toast.error("This field is required");
            return;
        }

        if (currentStep < totalSteps - 1) {
            setIsTransitioning(true);
            setCurrentStep(c => c + 1);
            setTimeout(() => setIsTransitioning(false), 150);
        } else {
            toast.success("Preview Completed! (Submit button would be here)");
        }
    };

    const handlePrev = () => {
        if (isTransitioning) return;
        if (currentStep > 0) {
            setIsTransitioning(true);
            setCurrentStep(c => c - 1);
            setTimeout(() => setIsTransitioning(false), 150);
        }
    };

    // Cast FormFieldData to FormField for Renderer compatibility
    // Note: FormFieldData uses 'id' as string (temp ID), FormField uses number.
    // QuestionRenderer expects FormField interface. We might need to cast or adapt.
    // However, QuestionRenderer is flexible enough if we ensure the structure matches.
    const rendererField = {
        ...currentField,
        id: parseInt(currentField.id.replace(/\D/g, '')) || 0, // Mock ID
        name: currentField.id, // Use temp ID as name for state key
        settings: {
            multipleSelection: currentField.multipleSelection,
            selectionType: currentField.selectionType,
            exactNumber: currentField.exactNumber,
            rangeMin: currentField.rangeMin,
            rangeMax: currentField.rangeMax,
            minLength: currentField.minLength,
            maxLength: currentField.maxLength,
            minNumber: currentField.minNumber,
            maxNumber: currentField.maxNumber,
            showTime: currentField.showTime,
            dateFormat: currentField.dateFormat,
        }
    } as unknown as FormField;

    return (
        <div className="flex flex-col h-full bg-white max-w-3xl mx-auto shadow-sm border-x border-gray-100">
            {/* Header Preview */}
            <div className="px-8 py-6 border-b bg-white text-center">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{formName || 'Untitled Form'}</h1>
                {formDescription && <p className="text-gray-500 whitespace-pre-wrap">{formDescription}</p>}
                <div className="mt-4 flex justify-center">
                    <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium">
                        Preview Mode
                    </span>
                </div>
            </div>

            {/* Question Area */}
            <div className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto">
                <div className="w-full max-w-xl animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <QuestionRenderer
                        field={rendererField}
                        stepNumber={currentStep + 1}
                        value={previewValues[currentField.id] ?? (currentField.type === 'checkbox' ? [] : '')}
                        onChange={(val) => setPreviewValues(prev => ({ ...prev, [currentField.id]: val }))}
                    />
                </div>
            </div>

            {/* Navigation */}
            <FormNavigation
                currentStep={currentStep}
                totalSteps={totalSteps}
                isLastStep={currentStep === totalSteps - 1}
                processing={false}
                onPrev={handlePrev}
                onNext={handleNext}
            />
        </div>
    );
}
