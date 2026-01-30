import { Input } from '@/Components/ui/input';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';

export default function EmailField({ field, value, onChange, mode }: BaseFieldProps) {
    if (mode === 'read') {
        const val = value as string;
        return (
            <div className="text-2xl font-medium h-12 flex items-center border-b-2 border-transparent w-full">
                {val ? (
                    <a href={`mailto:${val}`} className="text-primary hover:underline">
                        {val}
                    </a>
                ) : (
                    <span className="text-gray-900">-</span>
                )}
            </div>
        );
    }

    const isPreview = mode === 'preview';
    const splitValue = (value as string || '').split('@');
    const userPart = splitValue[0] || '';
    const domainPart = splitValue[1] || '';

    // If preview, we just show disabled inputs. Using value is fine if passed, or just empty.
    // QuestionRenderer handles split logic inside onChange.

    return (
        <div className={cn("flex items-center gap-4 w-full", isPreview && "opacity-60")}>
            <Input
                disabled={isPreview}
                value={userPart}
                onChange={(e) => {
                    onChange?.(`${e.target.value}@${domainPart}`);
                }}
                placeholder="username"
                className={cn(
                    "flex-1 border-0 border-b-2 border-gray-200 rounded-none px-0 shadow-none focus-visible:ring-0 bg-transparent h-12 transition-colors text-right",
                    isPreview
                        ? "text-2xl placeholder:text-blue-200 text-blue-600"
                        : "text-2xl placeholder:text-primary/40 text-primary focus-visible:border-primary"
                )}
            />
            <span className="text-2xl text-gray-400 font-medium select-none">@</span>
            <Input
                disabled={isPreview}
                value={domainPart}
                onChange={(e) => {
                    onChange?.(`${userPart}@${e.target.value}`);
                }}
                placeholder="example.com"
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
