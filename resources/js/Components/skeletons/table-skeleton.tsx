import { Skeleton } from "@/Components/ui/skeleton";

interface TableSkeletonProps {
    rows?: number;
    columns?: number;
    showHeader?: boolean;
}

export function TableSkeleton({
    rows = 5,
    columns = 5,
    showHeader = true,
}: TableSkeletonProps) {
    return (
        <div className="w-full overflow-hidden">
            {/* Table Header */}
            {showHeader && (
                <div className="flex gap-4 p-4 bg-gray-50/50 border-b">
                    {Array.from({ length: columns }).map((_, i) => (
                        <Skeleton
                            key={`header-${i}`}
                            className="h-4 flex-1"
                            style={{ maxWidth: i === 0 ? "200px" : "120px" }}
                        />
                    ))}
                </div>
            )}

            {/* Table Rows */}
            <div className="divide-y divide-gray-100">
                {Array.from({ length: rows }).map((_, rowIndex) => (
                    <div
                        key={`row-${rowIndex}`}
                        className="flex items-center gap-4 p-4 animate-pulse"
                        style={{
                            animationDelay: `${rowIndex * 100}ms`,
                        }}
                    >
                        {/* Icon placeholder */}
                        <Skeleton className="h-10 w-10 rounded-lg shrink-0" />

                        {/* Content placeholders */}
                        <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-3/4 max-w-[200px]" />
                            <Skeleton className="h-3 w-1/2 max-w-[150px]" />
                        </div>

                        {/* Additional columns */}
                        {columns > 2 && (
                            <div className="hidden sm:flex items-center gap-4">
                                <Skeleton className="h-8 w-8 rounded-full" />
                                <div className="space-y-1">
                                    <Skeleton className="h-3 w-20" />
                                    <Skeleton className="h-2 w-16" />
                                </div>
                            </div>
                        )}

                        {/* Badge placeholder */}
                        <Skeleton className="h-6 w-16 rounded-full hidden sm:block" />

                        {/* Action button placeholder */}
                        <Skeleton className="h-8 w-8 rounded-md" />
                    </div>
                ))}
            </div>
        </div>
    );
}

// Simplified list skeleton for forms index style
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="divide-y divide-gray-100">
            {Array.from({ length: rows }).map((_, i) => (
                <div
                    key={i}
                    className="p-4 sm:px-6 flex items-center justify-between"
                    style={{ animationDelay: `${i * 50}ms` }}
                >
                    <div className="flex flex-col gap-2 flex-1">
                        <Skeleton className="h-4 w-48" />
                        <div className="flex items-center gap-2">
                            <Skeleton className="h-3 w-24" />
                            <Skeleton className="h-3 w-20" />
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-5 w-14 rounded-full" />
                        <Skeleton className="h-8 w-8 rounded-md" />
                    </div>
                </div>
            ))}
        </div>
    );
}
