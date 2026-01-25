import { Button } from '@/Components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Form } from '@/types/forms';

interface FormHeaderProps {
    form: Form;
    onBack: () => void;
}

export function FormHeader({ form, onBack }: FormHeaderProps) {
    return (
        <div className="border-b px-6 py-4 flex items-center gap-4">
            <Button
                variant="ghost"
                size="icon"
                className="rounded-full hover:bg-gray-100 -ml-2"
                onClick={onBack}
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
    );
}
