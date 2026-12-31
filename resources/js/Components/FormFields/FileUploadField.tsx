import { useState } from 'react';
import { Button } from '@/Components/ui/button';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';
import {
    FileText,
    FileType2,
    FileSpreadsheet,
    Presentation,
    Upload,
    ExternalLink,
    AlertCircle,
    RefreshCw,
    Image as ImageIcon,
    Download,
} from 'lucide-react';
import { Link, usePage } from '@inertiajs/react';
import { toast } from 'sonner';
import { PageProps } from '@/types';

interface StoredFileMetadata {
    status: string;
    originalName: string;
    path?: string;
    googleUrl?: string;
    error?: string;
}

function parseStoredFileMetadata(rawValue: unknown): StoredFileMetadata {
    if (typeof rawValue === 'object' && rawValue !== null) {
        const record = rawValue as Record<string, unknown>;
        const path = typeof record.path === 'string' ? record.path : undefined;
        const originalName =
            typeof record.original_name === 'string' && record.original_name
                ? record.original_name
                : path?.split('/').pop() || 'Attached File';

        return {
            status: typeof record.status === 'string' ? record.status : 'uploaded',
            originalName,
            path,
            googleUrl: typeof record.google_url === 'string' ? record.google_url : undefined,
            error: typeof record.error === 'string' ? record.error : undefined,
        };
    }

    if (typeof rawValue === 'string') {
        try {
            const parsed = JSON.parse(rawValue);
            if (parsed && typeof parsed === 'object') {
                return parseStoredFileMetadata(parsed);
            }
        } catch {
            // Legacy plain path string e.g. "documents/file.pdf"
        }

        return {
            status: 'uploaded',
            originalName: rawValue.split('/').pop() || 'Attached File',
            path: rawValue,
        };
    }

    return {
        status: 'unknown',
        originalName: 'Attached File',
    };
}

export default function FileUploadField({
    field,
    value,
    onChange,
    mode,
    submissionId,
    valueId,
    canEdit = false,
}: BaseFieldProps & { submissionId?: number; valueId?: number; canEdit?: boolean }) {
    const [isDragging, setIsDragging] = useState(false);
    const readOnly = mode === 'read';
    const isPreview = mode === 'preview';

    // File handling
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (readOnly || isPreview) return;
        const file = e.target.files?.[0];
        if (file) handleFile(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (readOnly || isPreview) return;
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
    };

    const { config } = usePage<PageProps>().props;
    const maxSize = (config?.max_upload_size || 10240) * 1024; // KB to Bytes

    const handleFile = (file: File) => {
        if (file.size > maxSize) {
            toast.error(`File is too large. Max size is ${config?.max_upload_size / 1024}MB.`);
            return;
        }

        onChange?.(file);
    };

    const existingMeta = value && !(value instanceof File) ? parseStoredFileMetadata(value) : null;
    const isEditFailed = !readOnly && existingMeta?.status === 'failed';

    return (
        <div
            className={cn(
                "rounded-xl p-8 flex flex-col items-center justify-center text-gray-400 transition-colors cursor-pointer",
                readOnly ? "border-0 bg-gray-50/50 p-6" : "border-2 border-dashed border-gray-200 bg-gray-50 hover:border-primary/80 hover:bg-primary/5",
                !readOnly && isDragging && "border-primary bg-primary/10 scale-[1.02]",
                !readOnly && value && !isEditFailed && 'border-green-400 bg-green-50',
                isEditFailed && 'border-red-300 bg-red-50/60',
                (readOnly || isPreview) && "cursor-default"
            )}
            onDragOver={(e) => {
                e.preventDefault();
                if (!readOnly && !isPreview) setIsDragging(true);
            }}
            onDragLeave={(e) => {
                e.preventDefault();
                if (!readOnly && !isPreview) setIsDragging(false);
            }}
            onDrop={handleDrop}
            onClick={() => !readOnly && !isPreview && document.getElementById(`file-${field.id}`)?.click()}
        >
            <input
                id={`file-${field.id}`}
                type="file"
                className="hidden"
                onChange={handleFileSelect}
                disabled={readOnly || isPreview}
            />

            {value ? (
                <>
                    {value instanceof File ? (
                        <div className="flex flex-col items-center">
                            <FileText className="h-10 w-10 text-green-500 mb-2" />
                            <span className="text-gray-900 font-medium text-lg">{value.name}</span>
                            <span className="text-sm text-gray-500">{(value.size / 1024 / 1024).toFixed(2)} MB</span>
                            {!readOnly && !isPreview && <span className="text-xs text-green-600 mt-2 font-medium">Click to replace</span>}
                        </div>
                    ) : (
                        <div className="w-full">
                            {readOnly ? (() => {
                                if (!submissionId || !valueId) {
                                    return <p className="text-sm text-gray-500 italic">File uploaded (Preview unavailable)</p>;
                                }

                                const fileDownloadUrl = route('submissions.download', {
                                    submission: submissionId,
                                    value: valueId,
                                });

                                const fileOpenUrl = existingMeta?.googleUrl || route('submissions.view', {
                                    submission: submissionId,
                                    value: valueId,
                                });

                                const fileName = existingMeta?.originalName || 'Attached File';
                                const extension = fileName.split('.').pop()?.toLowerCase();
                                const isPdf = extension === 'pdf';
                                const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(extension || '');
                                const isWord = ['doc', 'docx'].includes(extension || '');
                                const isExcel = ['xls', 'xlsx', 'csv'].includes(extension || '');
                                const isPPT = ['ppt', 'pptx'].includes(extension || '');

                                if (existingMeta?.status === 'failed') {
                                    return (
                                        <div className="bg-white rounded-xl border border-red-200 overflow-hidden shadow-sm p-8 flex flex-col items-center justify-center text-center">
                                            <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mb-3">
                                                <AlertCircle className="h-8 w-8" />
                                            </div>
                                            <span className="text-sm font-medium text-gray-900 mb-1">
                                                {fileName}
                                            </span>
                                            <span className="text-xs text-red-600 font-medium mb-2">
                                                Upload Gagal
                                            </span>
                                            <p className="text-xs text-gray-500 mb-4 max-w-xs">
                                                {existingMeta.error || 'Upload gagal. Silakan edit dan submit ulang.'}
                                            </p>
                                            {canEdit && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                    className="gap-2 border-red-200 text-red-600 hover:bg-red-50"
                                                >
                                                    <Link href={route('submissions.edit', submissionId)}>
                                                        <RefreshCw className="h-3 w-3" /> Edit & Submit Ulang
                                                    </Link>
                                                </Button>
                                            )}
                                        </div>
                                    );
                                }

                                if (existingMeta?.status === 'uploading') {
                                    return (
                                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm p-8 flex flex-col items-center justify-center text-center">
                                            <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center mb-3 animate-pulse">
                                                <Upload className="h-8 w-8 animate-bounce" />
                                            </div>
                                            <span className="text-sm font-medium text-gray-900 mb-1">
                                                {fileName}
                                            </span>
                                            <span className="text-xs text-blue-600 font-medium mb-4">
                                                Processing upload to Google Drive...
                                            </span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => window.location.reload()}
                                                className="gap-2"
                                            >
                                                <RefreshCw className="h-3 w-3" /> Check Status
                                            </Button>
                                        </div>
                                    );
                                }

                                return (
                                    <div className="flex flex-col gap-3 w-full">
                                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                            <div className="p-6 sm:p-8 flex flex-col items-center justify-center bg-gray-50/50 text-center">
                                                <div className={cn(
                                                    "w-16 h-16 rounded-full flex items-center justify-center mb-3",
                                                    isImage ? "bg-indigo-50 text-indigo-600" :
                                                        isPdf ? "bg-red-50 text-red-500" :
                                                            isWord ? "bg-primary/5 text-primary" :
                                                                isExcel ? "bg-green-50 text-green-600" :
                                                                    isPPT ? "bg-orange-50 text-orange-500" : "bg-gray-100 text-gray-500"
                                                )}>
                                                    {isImage && <ImageIcon className="h-8 w-8" />}
                                                    {isPdf && <FileText className="h-8 w-8" />}
                                                    {isWord && <FileType2 className="h-8 w-8" />}
                                                    {isExcel && <FileSpreadsheet className="h-8 w-8" />}
                                                    {isPPT && <Presentation className="h-8 w-8" />}
                                                    {!isImage && !isPdf && !isWord && !isExcel && !isPPT && <FileText className="h-8 w-8 text-gray-400" />}
                                                </div>
                                                <span className="text-sm font-medium text-gray-800 mb-1 block max-w-full truncate px-4" title={fileName}>
                                                    {fileName}
                                                </span>
                                                <span className="text-xs text-gray-400 uppercase mb-4">
                                                    {extension || 'File'} • Google Drive
                                                </span>

                                                <div className="flex flex-wrap items-center justify-center gap-2">
                                                    <Button asChild size="sm" className="bg-primary hover:bg-primary/90 text-white">
                                                        <a href={fileOpenUrl} target="_blank" rel="noopener noreferrer">
                                                            <ExternalLink className="mr-2 h-4 w-4" />
                                                            Open in Google Drive
                                                        </a>
                                                    </Button>
                                                    <Button asChild size="sm" variant="outline" className="bg-white">
                                                        <a href={fileDownloadUrl} target="_blank" rel="noopener noreferrer">
                                                            <Download className="mr-2 h-4 w-4" />
                                                            Download
                                                        </a>
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })() : (
                                <div className="flex flex-col items-center text-center">
                                    {isEditFailed ? (
                                        <>
                                            <AlertCircle className="h-10 w-10 text-red-500 mb-2" />
                                            <span className="text-red-700 font-medium text-base max-w-full truncate px-4">
                                                {existingMeta?.originalName || 'Previous upload failed'}
                                            </span>
                                            <span className="text-xs text-red-600 mt-1 font-medium">
                                                Previous upload failed — click to upload a new file
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <FileText className="h-10 w-10 text-green-600 mb-2" />
                                            <span className="text-gray-900 font-medium text-lg max-w-full truncate px-4">
                                                {existingMeta?.originalName || 'Existing File'}
                                            </span>
                                            <span className="text-xs text-blue-600 mt-2 font-medium">
                                                Existing file attached — click to replace
                                            </span>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </>
            ) : (
                <>
                    <Upload className="h-8 w-8 mb-2" />
                    <span>{readOnly ? 'No file uploaded' : 'Click to upload or drag and drop'}</span>
                    {!readOnly && !isPreview && <span className="text-xs mt-1">Max file size: {config?.max_upload_size / 1024}MB</span>}
                </>
            )}
        </div>
    );
}
