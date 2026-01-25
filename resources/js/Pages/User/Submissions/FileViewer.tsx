import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/Components/ui/card';
import { ArrowLeft, Download, FileText, Image as ImageIcon, ExternalLink, FileSpreadsheet, FileType2, Presentation } from 'lucide-react';
import { Submission } from '@/types/forms';
import { cn } from '@/lib/utils';

interface Props {
    [key: string]: unknown;
    submission: Submission & { form: { name: string } };
    fileUrl: string;
    fileName: string;
    fileType: 'image' | 'pdf' | 'word' | 'excel' | 'powerpoint' | 'other';
    googleViewLink?: string | null;
}

export default function FileViewer({ auth, submission, fileUrl, fileName, fileType, googleViewLink }: PageProps<Props>) {
    // Enhanced extension detection if not provided by backend
    const getFileType = (name: string, type: string) => {
        if (type !== 'other') return type;
        const ext = name.split('.').pop()?.toLowerCase();
        if (['doc', 'docx'].includes(ext || '')) return 'word';
        if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'excel';
        if (['ppt', 'pptx'].includes(ext || '')) return 'powerpoint';
        return 'other';
    };

    const detectedType = getFileType(fileName, fileType);

    const backUrl = (() => {
        const params = new URLSearchParams(window.location.search);
        const source = params.get('source');
        return route('submissions.show', { submission: submission.id, source });
    })();

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        View File
                    </h2>
                    <Button variant="ghost" size="sm" className="h-8 gap-1 text-muted-foreground hover:bg-success/10 hover:text-success-text" asChild>
                        <Link href={backUrl}>
                            <ArrowLeft className="h-4 w-4" />
                            Back to Submission
                        </Link>
                    </Button>
                </div>
            }
        >
            <Head title={`View File - ${fileName}`} />

            <div className="py-6 max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">
                {/* File Info Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-col">
                        <h2 className="text-lg font-semibold text-gray-900 truncate max-w-[200px] md:max-w-md" title={fileName}>
                            {fileName}
                        </h2>
                        <p className="text-sm text-gray-500">
                            from {submission.form.name}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button asChild size="sm" variant="secondary">
                            <a href={fileUrl} download={fileName}>
                                <Download className="h-4 w-4 mr-2" />
                                Download
                            </a>
                        </Button>
                        <Button asChild size="sm" variant="outline">
                            <a href={fileUrl} target="_blank">
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Open Original
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Viewer Canvas */}
                <Card className="border-none shadow-sm bg-white overflow-hidden min-h-[600px] flex flex-col">
                    <CardHeader className="border-b bg-gray-50/50 py-4">
                        <div className="flex items-center gap-2">
                            {detectedType === 'image' && <ImageIcon className="h-5 w-5 text-blue-600" />}
                            {detectedType === 'pdf' && <FileText className="h-5 w-5 text-red-600" />}
                            {detectedType === 'word' && <FileType2 className="h-5 w-5 text-blue-500" />}
                            {detectedType === 'excel' && <FileSpreadsheet className="h-5 w-5 text-green-600" />}
                            {detectedType === 'powerpoint' && <Presentation className="h-5 w-5 text-orange-500" />}
                            {detectedType === 'other' && <FileText className="h-5 w-5 text-gray-400" />}
                            <div>
                                <CardTitle className="text-base font-medium">File Preview</CardTitle>
                                <CardDescription className="text-xs uppercase">
                                    {detectedType} Document
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="flex-1 p-0 flex items-center justify-center bg-gray-100/50">
                        {detectedType === 'image' ? (
                            <div className="p-4 md:p-8 w-full h-full flex items-center justify-center">
                                <img
                                    src={fileUrl}
                                    alt={fileName}
                                    className="max-w-full max-h-[80vh] object-contain shadow-lg rounded-lg"
                                />
                            </div>
                        ) : detectedType === 'pdf' ? (
                            <iframe
                                src={`${fileUrl}#toolbar=0`}
                                className="w-full h-[75vh]"
                                title={fileName}
                            />
                        ) : (
                            <div className="p-12 text-center max-w-md mx-auto">
                                <div className={cn(
                                    "w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm",
                                    detectedType === 'word' ? "bg-blue-50 text-blue-600" :
                                        detectedType === 'excel' ? "bg-green-50 text-green-600" :
                                            detectedType === 'powerpoint' ? "bg-orange-50 text-orange-500" :
                                                "bg-gray-100 text-gray-400"
                                )}>
                                    {detectedType === 'word' && <FileType2 className="h-10 w-10" />}
                                    {detectedType === 'excel' && <FileSpreadsheet className="h-10 w-10" />}
                                    {detectedType === 'powerpoint' && <Presentation className="h-10 w-10" />}
                                    {detectedType === 'other' && <FileText className="h-10 w-10" />}
                                </div>
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                    {detectedType === 'other' ? 'Preview not available' : `View ${detectedType.charAt(0).toUpperCase() + detectedType.slice(1)} File`}
                                </h3>
                                <p className="text-gray-500 mb-8 leading-relaxed">
                                    {detectedType === 'other'
                                        ? "This file type cannot be previewed directly in the browser."
                                        : `This is a Microsoft ${detectedType.charAt(0).toUpperCase() + detectedType.slice(1)} document. Please download it to view the full content.`}
                                </p>
                                <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
                                    {googleViewLink && (
                                        <Button asChild size="lg" className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md">
                                            <a href={googleViewLink} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="h-5 w-5 mr-2" />
                                                Open in Google {detectedType === 'excel' ? 'Sheets' : detectedType === 'powerpoint' ? 'Slides' : 'Docs'}
                                            </a>
                                        </Button>
                                    )}
                                    <Button asChild size="lg" variant={googleViewLink ? "outline" : "default"} className={cn("w-full", !googleViewLink && "shadow-md")}>
                                        <a href={fileUrl} download={fileName}>
                                            <Download className="h-5 w-5 mr-2" />
                                            Download File
                                        </a>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
