import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Trash2 } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { cn } from '@/lib/utils';
import { FormFieldData } from '@/types/form-builder';

interface StructureItemProps {
    field: FormFieldData;
    index: number;
    isSelected: boolean;
    onClick: () => void;
    onDelete: (e: React.MouseEvent) => void;
}

export function StructureItem({
    field,
    index,
    isSelected,
    onClick,
    onDelete
}: StructureItemProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: field.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                "group grid grid-cols-[auto_auto_1fr_auto] gap-2 items-center px-3 py-2 rounded-md cursor-pointer transition-colors text-sm w-full",
                isSelected ? "bg-gray-100 text-black font-medium" : "text-gray-600 hover:bg-gray-50",
                isDragging && "opacity-30"
            )}
            onClick={onClick}
        >
            <div
                {...attributes}
                {...listeners}
                className="text-gray-400 hover:text-black cursor-grab active:cursor-grabbing p-0.5 rounded w-max"
            >
                <GripVertical className="h-4 w-4" />
            </div>

            <div className="flex items-center justify-center h-6 w-6 rounded bg-white border shadow-sm text-xs font-medium text-gray-500">
                {index + 1}
            </div>

            <div className="min-w-0 flex items-center gap-1">
                <span className="truncate block w-full text-left">
                    {field.label || '...'}
                </span>
                {field.required && <span className="text-[10px] text-red-500 font-bold shrink-0">*</span>}
            </div>

            <Button
                size="icon"
                variant="ghost"
                className={cn(
                    "h-6 w-6 text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 shrink-0",
                    isSelected && "opacity-100"
                )}
                onClick={onDelete}
            >
                <Trash2 className="h-3 w-3" />
            </Button>
        </div>
    );
}
