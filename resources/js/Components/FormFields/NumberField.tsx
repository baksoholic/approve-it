import { Input } from '@/Components/ui/input';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';

export default function NumberField({ field, value, onChange, mode }: BaseFieldProps) {
    if (mode === 'read') {
        return (
            <div className="text-2xl font-medium text-gray-900 h-12 flex items-center border-b-2 border-transparent w-full">
                {value as string || '-'}
            </div>
        );
    }

    const isPreview = mode === 'preview';

    return (
        <div className="space-y-2">
            <Input
                type="number"
                disabled={isPreview}
                min={field.minNumber}
                max={field.maxNumber}
                value={(value as string) || ''}
                onKeyDown={(e) => {
                    if (isPreview) return;
                    if (['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Delete'].includes(e.key)) {
                        return;
                    }
                    if (!/[0-9]/.test(e.key) && e.key !== '.' && e.key !== '-') {
                        e.preventDefault();
                    }
                    if (e.key === '.' && (value as string).includes('.')) e.preventDefault();
                    if (e.key === '-' && (value as string).length > 0) e.preventDefault();
                }}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder="Type your answer here..."
                className={cn(
                    "border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent w-full h-12 transition-colors",
                    isPreview
                        ? "text-2xl placeholder:text-blue-200 text-blue-600"
                        : "text-2xl placeholder:text-primary/40 text-primary focus-visible:border-primary"
                )}
            />
            {(field.minNumber !== undefined || field.maxNumber !== undefined) && (
                <div className="text-xs text-gray-400 font-medium">
                    {field.minNumber !== undefined && field.maxNumber !== undefined
                        ? `Range: ${field.minNumber} - ${field.maxNumber}`
                        : field.minNumber !== undefined
                            ? `Min: ${field.minNumber}`
                            : `Max: ${field.maxNumber}`
                    }
                </div>
            )}
        </div>
    );
}
