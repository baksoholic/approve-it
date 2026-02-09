import { useState } from 'react';
import { Button } from '@/Components/ui/button';
import { BaseFieldProps } from './types';
import { cn } from '@/lib/utils';
import { FileText, FileType2, FileSpreadsheet, Presentation, Upload, ExternalLink, AlertCircle, RefreshCw } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { toast } from 'sonner';
import { router, usePage } from '@inertiajs/react';
import { PageProps } from '@/types';

export default function FileUploadField({
    field,
    value,
    onChange,
    mode,
    submissionId,
    valueId
}: BaseFieldProps & { submissionId?: number; valueId?: number }) {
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
        // Validate size
        if (file.size > maxSize) {
            toast.error(`File is too large. Max size is ${config?.max_upload_size / 1024}MB.`);
            return;
        }

        // Validate type if needed (optional based on field settings)
        // For now, accept all as per original implementation

        onChange?.(file);
    };

    return (
        <div
            className={cn(
                "rounded-xl p-8 flex flex-col items-center justify-center text-gray-400 transition-colors cursor-pointer",
                readOnly ? "border-0 bg-gray-50/50 p-6" : "border-2 border-dashed border-gray-200 bg-gray-50 hover:border-primary/80 hover:bg-primary/5",
                !readOnly && isDragging && "border-primary bg-primary/10 scale-[1.02]",
                !readOnly && value && 'border-green-400 bg-green-50',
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
                        // Existing file (from DB) - only applicable in edit/read mode if value is string/object
                        <div className="w-full">
                            {readOnly ? (() => {
                                // Logic for displaying existing file in read-only mode
                                // Ensure value is treated as string path or object
                                // Original implementation assumed value is string (path) or we construct URL
                                // Actually original implementation used `submissionId` and `valueId` to construct URL.

                                if (!submissionId || !valueId) {
                                    return <p className="text-sm text-gray-500 italic">File uploaded (Preview unavailable)</p>;
                                }

                                // Construct download URL
                                const fileDownloadUrl = route('submissions.download', {
                                    submission: submissionId,
                                    value: valueId
                                });

                                // Construct viewer URL if needed (or just use download)
                                // Original implementation had logic to detect PDF/Image etc.
                                // Let's simplify or try to replicate if we have filename.
                                // The `value` here might be just the path string provided by backend?
                                // In `QuestionRenderer`, `value` was `value` from props.

                                // Type check logic from original:
                                // Value can be: string path OR object {status, original_name} OR JSON string
                                let fileName = 'Attached File';
                                let parsedValue = value;
                                
                                // Parse JSON string if needed
                                if (typeof value === 'string') {
                                    try {
                                        const parsed = JSON.parse(value);
                                        if (parsed && typeof parsed === 'object') {
                                            parsedValue = parsed;
                                        }
                                    } catch {
                                        // Not JSON, keep as string
                                    }
                                }
                                
                                // Extract filename
                                if (typeof parsedValue === 'object' && parsedValue !== null) {
                                    if ('original_name' in parsedValue && parsedValue.original_name) {
                                        fileName = parsedValue.original_name;
                                    }
                                } else if (typeof parsedValue === 'string') {
                                    fileName = parsedValue.split('/').pop() || 'Attached File';
                                }

                                const extension = fileName.split('.').pop()?.toLowerCase();
                                const isPdf = extension === 'pdf';
                                const isImage = ['jpg', 'jpeg', 'png', 'webp'].includes(extension || '');
                                const isWord = ['doc', 'docx'].includes(extension || '');
                                const isExcel = ['xls', 'xlsx', 'csv'].includes(extension || '');
                                const isPPT = ['ppt', 'pptx'].includes(extension || '');

                                // Download URL with inline parameter for direct file access
                                const fileInlineUrl = `${fileDownloadUrl}?inline=1`;

                                // For viewer page (documents that need dedicated viewer)
                                const fileViewerUrl = route('submissions.view', {
                                    submission: submissionId,
                                    value: valueId
                                });

                                // Check for uploading status
                                const isUploading = (typeof parsedValue === 'object' && parsedValue !== null && 'status' in parsedValue && parsedValue.status === 'uploading');
                                
                                // Check for failed status
                                const isFailed = (typeof parsedValue === 'object' && parsedValue !== null && 'status' in parsedValue && parsedValue.status === 'failed');
                                const failedError = isFailed && 'error' in parsedValue ? parsedValue.error : 'Upload gagal. Silakan edit dan submit ulang.';

                                if (isFailed) {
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
                                                {failedError}
                                            </p>
                                            {submissionId && (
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

                                if (isUploading) {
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
                                                <ExternalLink className="h-3 w-3" /> Check Status
                                            </Button>
                                        </div>
                                    );
                                }

                                return (
                                    <div className="flex flex-col gap-4 w-full">
                                        {isImage ? (
                                            <div className="rounded-lg overflow-hidden border border-gray-200 shadow-sm relative group bg-white">
                                                <img
                                                    src={fileInlineUrl}
                                                    alt="Attachment"
                                                    className="w-full h-auto max-h-[400px] object-contain bg-gray-50"
                                                />
                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                                    <a href={fileInlineUrl} target="_blank" className="bg-white/90 text-gray-800 px-4 py-2 rounded-full shadow-lg font-medium text-sm hover:bg-white flex items-center gap-2">
                                                        <ExternalLink className="w-4 h-4" /> View Full
                                                    </a>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                                {/* File Preview Card */}
                                                <div className="p-8 flex flex-col items-center justify-center bg-gray-50/50 text-center">
                                                    <div className={cn(
                                                        "w-16 h-16 rounded-full flex items-center justify-center mb-3",
                                                        isPdf ? "bg-red-50 text-red-500" :
                                                            isWord ? "bg-primary/5 text-primary" :
                                                                isExcel ? "bg-green-50 text-green-600" :
                                                                    isPPT ? "bg-orange-50 text-orange-500" : "bg-gray-100"
                                                    )}>
                                                        {isPdf && <FileText className="h-8 w-8" />}
                                                        {isWord && <FileType2 className="h-8 w-8" />}
                                                        {isExcel && <FileSpreadsheet className="h-8 w-8" />}
                                                        {isPPT && <Presentation className="h-8 w-8" />}
                                                        {!isPdf && !isWord && !isExcel && !isPPT && <FileText className="h-8 w-8 text-gray-400" />}
                                                    </div>
                                                    <span className="text-sm font-medium text-gray-700 mb-4 block max-w-full truncate px-4" title={fileName}>
                                                        {fileName}
                                                    </span>

                                                    <Button asChild variant="outline" size="sm" className="bg-white">
                                                        <a href={fileViewerUrl} target="_blank">
                                                            <ExternalLink className="mr-2 h-4 w-4" />
                                                            {isPdf ? 'Open PDF' : 'View Document'}
                                                        </a>
                                                    </Button>
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-center gap-2">
                                            <Button asChild size="sm" variant="secondary" className="bg-gray-100 hover:bg-gray-200 text-gray-700">
                                                <a href={fileDownloadUrl} target="_blank">
                                                    <Upload className="mr-2 h-4 w-4 rotate-180" /> Download {extension?.toUpperCase() || 'File'}
                                                </a>
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })() : (
                                <div className="flex flex-col items-center">
                                    <FileText className="h-10 w-10 text-gray-400 mb-2" />
                                    <span className="text-gray-900 font-medium text-lg max-w-full truncate px-4">
                                        {(() => {
                                            try {
                                                if (typeof value === 'object' && value !== null && 'original_name' in value) return (value as any).original_name;
                                                if (typeof value === 'string') {
                                                    if (value.startsWith('{')) {
                                                        const p = JSON.parse(value);
                                                        if (p && p.original_name) return p.original_name;
                                                    }
                                                    return value.split('/').pop();
                                                }
                                            } catch (e) { }
                                            return 'Existing File';
                                        })()}
                                    </span>
                                    <span className="text-xs text-blue-600 mt-2 font-medium">Click to replace</span>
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
