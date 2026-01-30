import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
import { toast } from 'sonner';

export default function CheckboxField({ field, value, onChange, mode }: BaseFieldProps) {
    const readOnly = mode === 'read';
    const isPreview = mode === 'preview';

    const handleCheckboxChange = (option: string) => {
        if (readOnly || isPreview) return;
        const currentValues = (value || []) as string[];
        const isChecked = currentValues.includes(option);

        // Single Selection Mode
        if (!field.multipleSelection) {
            onChange?.(isChecked ? [] : [option]);
            return;
        }

        // Multiple Selection Mode
        if (isChecked) {
            onChange?.(currentValues.filter((v) => v !== option));
        } else {
            // Check limits
            if (field.selectionType === 'exact' && field.exactNumber) {
                if (currentValues.length >= field.exactNumber) {
                    toast.error(`You can only select exactly ${field.exactNumber} options`);
                    return;
                }
            }
            if (field.selectionType === 'range' && field.rangeMax) {
                if (currentValues.length >= field.rangeMax) {
                    toast.error(`You can select up to ${field.rangeMax} options`);
                    return;
                }
            }
            onChange?.([...currentValues, option]);
        }
    };

    const handleOtherOptionClick = () => {
        if (readOnly || isPreview) return;
        const values = (value || []) as string[];
        const otherValue = values.find(v => !field.options.includes(v));

        let newValues = [...values];

        // If currently selected (has value not in options), deselect it
        if (otherValue !== undefined) {
            newValues = newValues.filter(v => v !== otherValue);
            onChange?.(newValues);
            return;
        }

        // If not selected, select it (add empty string)
        if (!field.multipleSelection) {
            onChange?.(['']);
        } else {
            // Check limits before adding
            if (field.selectionType === 'exact' && field.exactNumber && values.length >= field.exactNumber) {
                toast.error(`You can only select exactly ${field.exactNumber} options`);
                return;
            }
            if (field.selectionType === 'range' && field.rangeMax && values.length >= field.rangeMax) {
                toast.error(`You can select up to ${field.rangeMax} options`);
                return;
            }
            onChange?.([...values, '']);
        }
    };

    const handleOtherInputChange = (newValue: string) => {
        if (readOnly || isPreview) return;
        const values = (value || []) as string[];
        const otherValue = values.find(v => !field.options.includes(v));

        let newValues = [...values];

        // If we have single selection mode
        if (!field.multipleSelection) {
            // If typing in other, clear everything else and set only this new value
            onChange?.([newValue]);
            return;
        }

        // Multiple selection mode
        if (otherValue !== undefined) {
            // Updating existing other value
            newValues = newValues.map(v => v === otherValue ? newValue : v);
        } else {
            // Adding new message (should restrict by limits too, but usually click happens first)
            // For safety:
            if (field.selectionType === 'exact' && field.exactNumber && values.length >= field.exactNumber && otherValue === undefined) {
                toast.error(`You can only select exactly ${field.exactNumber} options`);
                return;
            }
            if (field.selectionType === 'range' && field.rangeMax && values.length >= field.rangeMax && otherValue === undefined) {
                toast.error(`You can select up to ${field.rangeMax} options`);
                return;
            }

            newValues.push(newValue);
        }
        onChange?.(newValues);
    };

    return (
        <div className="space-y-3">
            {/* Badges */}
            {!readOnly && !isPreview && (
                <div className="flex flex-wrap gap-2 mb-4">
                    {!field.multipleSelection && (
                        <Badge variant="outline" className="text-gray-400 font-medium italic border-gray-200">
                            Single selection
                        </Badge>
                    )}
                    {field.multipleSelection && (!field.selectionType || field.selectionType === 'unlimited') && (
                        <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/20 font-medium">
                            Select many
                        </Badge>
                    )}
                    {field.selectionType === 'exact' && field.exactNumber && (
                        <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/20 font-medium">
                            Select exactly {field.exactNumber}
                        </Badge>
                    )}
                    {field.selectionType === 'range' && (
                        <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/20 font-medium">
                            Select between {field.rangeMin || 0} and {field.rangeMax || 'unlimited'}
                        </Badge>
                    )}
                </div>
            )}

            {field.options.map((opt: string, i: number) => {
                const values = (value || []) as string[];
                const isChecked = values.includes(opt);

                const Container = (readOnly || isPreview) ? 'div' : 'button';

                return (
                    <Container
                        key={i}
                        type={(readOnly || isPreview) ? undefined : "button"}
                        onClick={() => handleCheckboxChange(opt)}
                        className={cn(
                            "group relative flex items-center gap-4 w-full p-3 pl-4 pr-12 border-2 rounded-lg transition-all text-left",
                            isChecked
                                ? (readOnly ? "border-primary/30 bg-primary/10" : "border-primary bg-primary/5 shadow-sm")
                                : (readOnly ? "border-gray-100 bg-gray-50/30 opacity-60" : "border-primary/30 bg-primary/5"),
                            !readOnly && !isPreview && !isChecked && "hover:border-primary/50 hover:bg-primary/10",
                            (readOnly || isPreview) && "cursor-default"
                        )}
                    >
                        <div
                            className={cn(
                                "flex items-center justify-center h-8 w-8 rounded border-2 text-sm font-bold shadow-sm shrink-0 transition-colors",
                                isChecked
                                    ? (readOnly ? 'bg-primary/80 border-primary/80 text-white' : 'bg-primary border-primary text-white')
                                    : (readOnly ? 'bg-white border-gray-200 text-gray-300' : 'bg-white border-primary/30 text-primary')
                            )}
                        >
                            {isChecked ? (
                                <Check className="h-4 w-4" />
                            ) : (
                                String.fromCharCode(65 + i)
                            )}
                        </div>
                        <span className={cn(
                            "text-xl font-medium",
                            isChecked ? "text-primary" : (readOnly ? "text-gray-400 text-base" : "text-primary")
                        )}>
                            {opt}
                        </span>
                    </Container>
                );
            })}

            {field.hasOtherOption && (
                <div
                    onClick={handleOtherOptionClick}
                    className={cn(
                        "group relative flex items-center gap-4 w-full p-3 pl-4 pr-4 border-2 rounded-lg transition-all text-left cursor-pointer",
                        (() => {
                            const values = (value || []) as string[];
                            const hasOtherValue = values.some(v => !field.options.includes(v));
                            return hasOtherValue ? 'border-primary bg-primary/5 shadow-sm' : 'border-primary/30 bg-primary/5';
                        })(),
                        (readOnly || isPreview) && "cursor-default"
                    )}
                >
                    <div
                        className={`flex items-center justify-center h-8 w-8 rounded border-2 text-sm font-bold shadow-sm shrink-0 transition-colors ${(() => {
                            const values = (value || []) as string[];
                            const hasOtherValue = values.some(v => !field.options.includes(v));
                            return hasOtherValue ? 'bg-primary border-primary text-white' : 'bg-white border-primary/30 text-primary';
                        })()}`}
                    >
                        {(() => {
                            const values = (value || []) as string[];
                            const hasOtherValue = values.some(v => !field.options.includes(v));
                            return hasOtherValue ? <Check className="h-4 w-4" /> : String.fromCharCode(65 + field.options.length);
                        })()}
                    </div>
                    <Input
                        placeholder="Other..."
                        className={cn(
                            "flex-1 border-none bg-transparent !text-xl !md:text-xl text-primary font-medium placeholder:text-primary/50 focus-visible:ring-0 p-0 h-auto shadow-none",
                            (readOnly || isPreview) && "cursor-default"
                        )}
                        readOnly={readOnly || isPreview}
                        value={(() => {
                            const values = (value || []) as string[];
                            return values.find(v => !field.options.includes(v)) || '';
                        })()}
                        onChange={(e) => handleOtherInputChange(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
}
