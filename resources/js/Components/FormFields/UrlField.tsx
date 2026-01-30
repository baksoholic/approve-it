import { Input } from '@/Components/ui/input';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';
import { Link as LinkIcon } from 'lucide-react';

export default function UrlField({ field, value, onChange, mode }: BaseFieldProps) {
    if (mode === 'read') {
        const val = value as string;
        return (
            <div className="flex items-center gap-2">
                <LinkIcon className="h-5 w-5 text-gray-400" />
                <a
                    href={val}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-2xl font-medium text-primary hover:underline break-all"
                >
                    {val || '-'}
                </a>
            </div>
        );
    }

    const isPreview = mode === 'preview';

    return (
        <div className="relative">
            <LinkIcon className="absolute left-0 top-3 h-5 w-5 text-gray-400" />
            <Input
                type="url"
                disabled={isPreview}
                value={(value as string) || ''}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder="https://example.com"
                className={cn(
                    "border-0 border-b-2 border-gray-200 rounded-none pl-8 shadow-none focus-visible:ring-0 bg-transparent h-12 transition-colors",
                    isPreview
                        ? "text-2xl placeholder:text-blue-200 text-blue-600"
                        : "text-2xl placeholder:text-primary/40 text-primary focus-visible:border-primary"
                )}
            />
        </div>
    );
}
