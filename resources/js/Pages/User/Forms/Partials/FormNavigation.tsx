import { Button } from '@/Components/ui/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface FormNavigationProps {
    currentStep: number;
    totalSteps: number;
    isLastStep: boolean;
    processing: boolean;
    onPrev: () => void;
    onNext: () => void;
    submitLabel?: string;
}

export function FormNavigation({
    currentStep,
    totalSteps,
    isLastStep,
    processing,
    onPrev,
    onNext,
    submitLabel = 'Submit',
}: FormNavigationProps) {
    return (
        <div className="border-t px-6 py-4 flex items-center justify-between bg-white">
            <div className="text-sm text-gray-500">
                {currentStep + 1} of {totalSteps}
            </div>
            <div className="flex items-center gap-3">
                {currentStep > 0 && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onPrev}
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                )}
                {isLastStep ? (
                    <Button
                        type="submit"
                        disabled={processing}
                        className="bg-primary hover:bg-primary/90"
                    >
                        {processing ? 'Submitting...' : submitLabel}
                    </Button>
                ) : (
                    <Button
                        type="button"
                        onClick={onNext}
                        className="bg-primary hover:bg-primary/90"
                    >
                        Next <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}
