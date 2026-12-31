import { Button } from '@/Components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu';
import { SubmissionFileLink } from '@/types/forms';
import { ExternalLink, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
    files?: SubmissionFileLink[];
    variant?: 'icon' | 'button';
    className?: string;
}

export function FileLinksMenu({ files, variant = 'button', className }: Props) {
    const uploadedFiles = (files || []).filter((file) => file.status === 'uploaded');

    if (uploadedFiles.length === 0) {
        return null;
    }

    if (uploadedFiles.length === 1) {
        const file = uploadedFiles[0];

        return (
            <Button
                variant={variant === 'icon' ? 'ghost' : 'outline'}
                size={variant === 'icon' ? 'icon' : 'sm'}
                asChild
                className={cn(
                    variant === 'icon'
                        ? 'h-8 w-8 text-blue-600 hover:bg-blue-50 hover:text-blue-700'
                        : 'text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700',
                    className
                )}
            >
                <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open ${file.name} in Google Drive`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <ExternalLink className={cn('h-4 w-4', variant === 'button' && 'mr-1.5')} />
                    {variant === 'button' && <span>Open Drive</span>}
                </a>
            </Button>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant={variant === 'icon' ? 'ghost' : 'outline'}
                    size={variant === 'icon' ? 'icon' : 'sm'}
                    className={cn(
                        variant === 'icon'
                            ? 'h-8 w-8 text-blue-600 hover:bg-blue-50 hover:text-blue-700'
                            : 'text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700',
                        className
                    )}
                    title={`Open ${uploadedFiles.length} files in Google Drive`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <ExternalLink className={cn('h-4 w-4', variant === 'button' && 'mr-1.5')} />
                    {variant === 'button' && <span>Drive ({uploadedFiles.length})</span>}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                    Open in Google Drive
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {uploadedFiles.map((file) => (
                    <DropdownMenuItem key={file.id} asChild>
                        <a
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 cursor-pointer"
                        >
                            <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium truncate">{file.name}</p>
                                <p className="text-[10px] text-muted-foreground truncate">{file.label}</p>
                            </div>
                            <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />
                        </a>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
