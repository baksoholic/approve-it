import { Skeleton } from "@/Components/ui/skeleton";

interface FormSkeletonProps {
    fields?: number;
    hasFileUpload?: boolean;
}

export function FormSkeleton({ fields = 4, hasFileUpload = false }: FormSkeletonProps) {
    return (
        <div className="space-y-6">
            {Array.from({ length: fields }).map((_, i) => (
                <div key={i} className="space-y-2" style={{ animationDelay: `${i * 50}ms` }}>
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-11 w-full rounded-xl" />
                </div>
            ))}

            {hasFileUpload && (
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-32 w-full rounded-xl border-2 border-dashed" />
                </div>
            )}

            <div className="flex items-center justify-end gap-4 pt-4 border-t">
                <Skeleton className="h-10 w-20" />
                <Skeleton className="h-10 w-32 rounded-xl" />
            </div>
        </div>
    );
}

// Profile form skeleton
export function ProfileFormSkeleton() {
    return (
        <div className="space-y-8">
            {/* Avatar section */}
            <div className="flex items-center gap-6">
                <Skeleton className="h-20 w-20 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-8 w-24 rounded-md" />
                </div>
            </div>

            {/* Form fields */}
            <div className="grid gap-6 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-11 w-full rounded-xl" />
                    </div>
                ))}
            </div>

            {/* Full width field */}
            <div className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-24 w-full rounded-xl" />
            </div>

            {/* Submit button */}
            <div className="flex justify-end">
                <Skeleton className="h-11 w-32 rounded-xl" />
            </div>
        </div>
    );
}
