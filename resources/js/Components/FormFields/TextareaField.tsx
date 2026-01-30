import { Textarea } from '@/Components/ui/textarea';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';

export default function TextareaField({ field, value, onChange, mode }: BaseFieldProps) {
    if (mode === 'read') {
        return (
            <div className="text-xl font-medium text-gray-900 w-full leading-relaxed whitespace-pre-wrap py-2">
                {value as string || '-'}
            </div>
        );
    }

    const isPreview = mode === 'preview';

    return (
        <div className="space-y-2">
            <Textarea
                disabled={isPreview}
                value={(value as string) || ''}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder="Type your answer here..."
                maxLength={field.maxLength}
                className={cn(
                    "border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent min-h-[100px] resize-none transition-colors",
                    isPreview
                        ? "text-xl placeholder:text-blue-200 text-blue-600"
                        : "text-xl placeholder:text-primary/40 text-primary focus-visible:border-primary"
                )}
            />
            {/* Show counters if needed, similar to TextInput. The provided files had counters for textarea too in QuestionRenderer but NOT explicitly in CanvasPreview (checked source: CanvasPreview has it at lines 339-347). */}
            {(field.minLength || field.maxLength) && (
                <div className="flex justify-between items-center text-xs text-gray-400 font-medium">
                    <div>
                        {field.minLength && `Min: ${field.minLength}`}
                    </div>
                    <div>
                        {isPreview ? `0 / ${field.maxLength || '∞'}` : (
                            <span className={field.maxLength && (value as string || '').length > field.maxLength ? 'text-red-500' : ''}>
                                {(value as string || '').length} / {field.maxLength || '∞'}
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
