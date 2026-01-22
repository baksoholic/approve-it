import { Skeleton } from "@/Components/ui/skeleton";

interface CardSkeletonProps {
    count?: number;
    showImage?: boolean;
}

export function CardSkeleton({ count = 3, showImage = false }: CardSkeletonProps) {
    return (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm"
                    style={{ animationDelay: `${i * 100}ms` }}
                >
                    {showImage && <Skeleton className="h-40 w-full rounded-none" />}
                    <div className="p-6 space-y-4">
                        <Skeleton className="h-5 w-3/4" />
                        <div className="space-y-2">
                            <Skeleton className="h-3 w-full" />
                            <Skeleton className="h-3 w-5/6" />
                        </div>
                        <div className="flex items-center justify-between pt-2">
                            <Skeleton className="h-6 w-20 rounded-full" />
                            <Skeleton className="h-8 w-8 rounded-md" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

// Stats card skeleton for dashboard
export function StatsCardSkeleton({ count = 4 }: { count?: number }) {
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm"
                    style={{ animationDelay: `${i * 75}ms` }}
                >
                    <div className="flex items-center justify-between">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-8 w-8 rounded-lg" />
                    </div>
                    <div className="mt-4 space-y-2">
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-3 w-32" />
                    </div>
                </div>
            ))}
        </div>
    );
}

// Single content card skeleton
export function ContentCardSkeleton() {
    return (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
            <div className="p-6 space-y-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                    </div>
                </div>
                <div className="space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                </div>
            </div>
        </div>
    );
}
