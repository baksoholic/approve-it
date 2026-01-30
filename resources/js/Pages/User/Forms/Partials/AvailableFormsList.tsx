import { Link } from '@inertiajs/react';
import { Form } from '@/types/forms';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { FileText, Play } from 'lucide-react';

interface AvailableFormsListProps {
    forms: Form[];
    isLoading: boolean;
    viewType: 'grid' | 'list';
}

export default function AvailableFormsList({ forms, isLoading, viewType }: AvailableFormsListProps) {
    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                    <Card key={i} className="flex flex-col h-full border-slate-200 overflow-hidden">
                        <div className="h-48 bg-gray-100 animate-pulse" />
                        <CardHeader>
                            <div className="h-6 bg-gray-100 rounded w-3/4 animate-pulse mb-2" />
                            <div className="h-4 bg-gray-100 rounded w-1/2 animate-pulse" />
                        </CardHeader>
                        <CardContent className="flex-grow">
                            <div className="h-4 bg-gray-100 rounded w-full animate-pulse mb-2" />
                            <div className="h-4 bg-gray-100 rounded w-2/3 animate-pulse" />
                        </CardContent>
                        <CardFooter className="pt-0">
                            <div className="h-10 bg-gray-100 rounded w-full animate-pulse" />
                        </CardFooter>
                    </Card>
                ))}
            </div>
        );
    }

    if (viewType === 'grid') {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {forms.map(form => (
                    <Card key={form.id} className="group hover:shadow-md transition-all duration-200 border-slate-200 flex flex-col h-full">
                        <CardHeader className="flex-1">
                            <div className="h-10 w-10 rounded-lg bg-info/10 text-info-text flex items-center justify-center mb-3 group-hover:bg-info group-hover:text-info-foreground transition-colors">
                                <FileText className="h-5 w-5" />
                            </div>
                            <CardTitle className="text-lg">{form.name}</CardTitle>
                            <CardDescription className="line-clamp-2">{form.description}</CardDescription>
                        </CardHeader>
                        <CardFooter className="mt-auto">
                            <Button asChild className="w-full bg-primary hover:bg-primary/90">
                                <Link href={route('forms.show', form.id)}>
                                    <Play className="ml-2 h-4 w-4" /> Start Application
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
                {forms.length === 0 && (
                    <div className="col-span-full border border-dashed rounded-xl bg-white">
                        <EmptyState
                            icon={FileText}
                            title="No forms available"
                            description="No forms match your search criteria. Try adjusting your filters."
                        />
                    </div>
                )}
            </div>
        );
    }

    return (
        <Card>
            <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                    {forms.map(form => (
                        <div key={form.id} className="flex items-center justify-between p-4 hover:bg-slate-50/50 transition-colors">
                            <div className="flex items-center gap-4">
                                <div className="h-10 w-10 rounded-lg bg-info/10 text-info-text flex items-center justify-center shrink-0">
                                    <FileText className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-medium text-slate-900">{form.name}</h3>
                                    {form.description && (
                                        <p className="text-sm text-slate-500 line-clamp-1">{form.description}</p>
                                    )}
                                </div>
                            </div>

                            <Button asChild size="sm" className="bg-primary hover:bg-primary/90">
                                <Link href={route('forms.show', form.id)}>
                                    <Play className="ml-2 h-4 w-4" /> Start
                                </Link>
                            </Button>
                        </div>
                    ))}
                    {forms.length === 0 && (
                        <div className="border border-dashed rounded-xl bg-white m-4">
                            <EmptyState
                                icon={FileText}
                                title="No forms available"
                                description="No forms match your search criteria. Try adjusting your filters."
                            />
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
