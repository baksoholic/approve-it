import { Input } from '@/Components/ui/input';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';

export default function TextInputField({ field, value, onChange, mode }: BaseFieldProps) {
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
                disabled={isPreview}
                value={(value as string) || ''}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder={isPreview ? "Type your answer here..." : "Type your answer here..."}
                maxLength={field.maxLength}
                className={cn(
                    "border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent h-12 transition-colors",
                    isPreview
                        ? "text-2xl placeholder:text-blue-200 text-blue-600"
                        : "text-2xl placeholder:text-primary/40 text-primary focus-visible:border-primary"
                )}
            />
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
