import { Link } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PaginationLink[];
}

export default function Pagination({ links }: PaginationProps) {
    // If there is only one page, don't show pagination
    if (links.length <= 3) return null;

    return (
        <div className="flex flex-wrap justify-center gap-2 mt-6">
            {links.map((link, index) => {
                // Decode HTML entities (like &laquo;)
                const label = link.label
                    .replace('&laquo; Previous', '')
                    .replace('Next &raquo;', '')
                    .trim();

                const isPrev = link.label.includes('Previous');
                const isNext = link.label.includes('Next');

                if (link.url === null) {
                    return (
                        <Button
                            key={index}
                            variant="outline"
                            size="icon"
                            disabled
                            className="bg-muted text-muted-foreground opacity-50"
                        >
                            {isPrev ? <ChevronLeft className="h-4 w-4" /> : isNext ? <ChevronRight className="h-4 w-4" /> : label}
                        </Button>
                    );
                }

                return (
                    <Button
                        key={index}
                        variant={link.active ? "default" : "outline"}
                        size={isPrev || isNext ? "icon" : "default"}
                        className={cn(
                            link.active && "bg-primary text-primary-foreground hover:bg-primary/90",
                            !isPrev && !isNext && "min-w-[40px]"
                        )}
                        asChild
                    >
                        <Link href={link.url} preserveScroll preserveState>
                            {isPrev ? <ChevronLeft className="h-4 w-4" /> : isNext ? <ChevronRight className="h-4 w-4" /> : label}
                        </Link>
                    </Button>
                );
            })}
        </div>
    );
}
