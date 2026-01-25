import {
    Pagination as PaginationRoot,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
    PaginationEllipsis,
} from "@/Components/ui/pagination"

interface PaginationLinkType {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PaginationLinkType[];
}

export default function Pagination({ links }: PaginationProps) {
    if (links.length <= 3) return null;

    const prevLink = links[0];
    const nextLink = links[links.length - 1];
    const pageLinks = links.slice(1, -1);

    return (
        <PaginationRoot className="mt-6">
            <PaginationContent>
                {/* Previous Button */}
                <PaginationItem>
                    {prevLink.url ? (
                        <PaginationPrevious href={prevLink.url} preserveScroll preserveState />
                    ) : (
                        <PaginationPrevious href="#" className="pointer-events-none opacity-50" />
                    )}
                </PaginationItem>

                {/* Numbered Links */}
                {pageLinks.map((link, index) => {
                    const label = link.label.replace('&laquo;', '').replace('&raquo;', '').trim();

                    // Handle ellipsis "..."
                    if (label === '...') {
                        return (
                            <PaginationItem key={index}>
                                <PaginationEllipsis />
                            </PaginationItem>
                        );
                    }

                    return (
                        <PaginationItem key={index}>
                            <PaginationLink
                                href={link.url || '#'}
                                isActive={link.active}
                                preserveScroll
                                preserveState
                                className={!link.url ? 'pointer-events-none opacity-50' : ''}
                            >
                                {label}
                            </PaginationLink>
                        </PaginationItem>
                    );
                })}

                {/* Next Button */}
                <PaginationItem>
                    {nextLink.url ? (
                        <PaginationNext href={nextLink.url} preserveScroll preserveState />
                    ) : (
                        <PaginationNext href="#" className="pointer-events-none opacity-50" />
                    )}
                </PaginationItem>
            </PaginationContent>
        </PaginationRoot>
    );
}

