import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/Components/ui/card';
import { ArrowLeft, Download, FileText, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { Submission } from '@/types/forms';

interface Props {
    [key: string]: unknown;
    submission: Submission & { form: { name: string } };
    fileUrl: string;
    fileName: string;
    fileType: 'image' | 'pdf' | 'other';
}

export default function FileViewer({ auth, submission, fileUrl, fileName, fileType }: PageProps<Props>) {
    return (
        <AuthenticatedLayout
            header={false}
        >
            <Head title={`View File - ${fileName}`} />

            <div className="py-8 max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">
                {/* Back Button and Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="sm" className="text-gray-500 hover:text-gray-700">
                            <Link href={(() => {
                                const params = new URLSearchParams(window.location.search);
                                const source = params.get('source');
                                return route('submissions.show', { submission: submission.id, source });
                            })()}>
                                <ArrowLeft className="h-4 w-4 mr-1" />
                                Back to Submission
                            </Link>
                        </Button>
                        <div className="h-4 w-px bg-gray-200 mx-2 hidden sm:block" />
                        <div className="flex flex-col">
                            <h2 className="text-sm font-semibold text-gray-900 truncate max-w-[200px] md:max-w-md" title={fileName}>
                                {fileName}
                            </h2>
                            <p className="text-xs text-gray-500">
                                from {submission.form.name}
                            </p>
                        </div>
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
                            {fileType === 'image' ? (
                                <ImageIcon className="h-5 w-5 text-blue-600" />
                            ) : (
                                <FileText className="h-5 w-5 text-red-600" />
                            )}
                            <div>
                                <CardTitle className="text-base font-medium">File Preview</CardTitle>
                                <CardDescription className="text-xs">
                                    {fileType.toUpperCase()} Document
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="flex-1 p-0 flex items-center justify-center bg-gray-100/50">
                        {fileType === 'image' ? (
                            <div className="p-4 md:p-8 w-full h-full flex items-center justify-center">
                                <img
                                    src={fileUrl}
                                    alt={fileName}
                                    className="max-w-full max-h-[80vh] object-contain shadow-lg rounded-lg"
                                />
                            </div>
                        ) : fileType === 'pdf' ? (
                            <iframe
                                src={`${fileUrl}#toolbar=0`}
                                className="w-full h-[75vh]"
                                title={fileName}
                            />
                        ) : (
                            <div className="p-12 text-center">
                                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <FileText className="h-8 w-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">Preview not available</h3>
                                <p className="text-gray-500 mb-6">This file type cannot be previewed directly. Please download the file to view its content.</p>
                                <Button asChild>
                                    <a href={fileUrl} download={fileName}>
                                        <Download className="h-4 w-4 mr-2" />
                                        Download File
                                    </a>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
