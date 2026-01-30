import { Input } from '@/Components/ui/input';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';

export default function PhoneField({ field, value, onChange, mode }: BaseFieldProps) {
    if (mode === 'read') {
        return (
            <div className="text-2xl font-medium text-gray-900 h-12 flex items-center border-b-2 border-transparent w-full">
                {value as string || '-'}
            </div>
        );
    }

    const isPreview = mode === 'preview';
    const valParts = (value as string || '').split(' ');
    const code = valParts[0] || field.phoneCode || '+62';
    const number = valParts[1] || '';

    return (
        <div className={cn("flex items-center gap-4 w-full", isPreview && "opacity-60")}>
            <Input
                disabled={isPreview}
                value={code}
                onChange={(e) => {
                    const newCode = e.target.value;
                    onChange?.(`${newCode} ${number}`.trim());
                }}
                placeholder="+62"
                className={cn(
                    "w-24 border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent h-12 transition-colors text-center",
                    isPreview
                        ? "text-2xl placeholder:text-blue-200 text-blue-600"
                        : "text-2xl placeholder:text-primary/40 text-primary focus-visible:border-primary"
                )}
            />
            <Input
                type="tel"
                disabled={isPreview}
                value={number}
                onChange={(e) => {
                    const rawValue = e.target.value.replace(/\D/g, ''); // Digits only
                    let formatted = rawValue;

                    if (rawValue.length > 3 && rawValue.length <= 7) {
                        formatted = `${rawValue.slice(0, 3)}-${rawValue.slice(3)}`;
                    } else if (rawValue.length > 7) {
                        formatted = `${rawValue.slice(0, 3)}-${rawValue.slice(3, 7)}-${rawValue.slice(7, 15)}`;
                    }

                    onChange?.(`${code} ${formatted}`.trim());
                }}
                maxLength={17} // Adjust for dashes (15 digits + 2 dashes)
                placeholder="8xx-xxxx-xxxx"
                className={cn(
                    "flex-1 border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent h-12 transition-colors",
                    isPreview
                        ? "text-2xl placeholder:text-blue-200 text-blue-600"
                        : "text-2xl placeholder:text-primary/40 text-primary focus-visible:border-primary"
                )}
            />
        </div>
    );
}
