import { useState } from 'react';
import { Type, AlignLeft, Hash, CheckSquare, Calendar, CalendarClock, CalendarRange, Mail, Phone, Upload, Link as LinkIcon, Plus } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/Components/ui/dialog";

interface ElementsSelectorProps {
    addField: (type: any) => void;
}

export function ElementsSelector({ addField }: ElementsSelectorProps) {
    const [open, setOpen] = useState(false);

    const questionTypes = [
        {
            type: 'text',
            label: 'Short Text',
            icon: Type,
            description: 'Simple text input for short answers'
        },
        {
            type: 'textarea',
            label: 'Long Text',
            icon: AlignLeft,
            description: 'Multi-line text area for longer responses'
        },
        {
            type: 'number',
            label: 'Number',
            icon: Hash,
            description: 'Input restricted to numerical values'
        },
        {
            type: 'checkbox',
            label: 'Multiple Select',
            icon: CheckSquare,
            description: 'Select multiple options'
        },
        {
            type: 'datetime',
            label: 'Date Time',
            icon: CalendarClock,
            description: 'Pick date and time'
        },
        {
            type: 'daterange',
            label: 'Date Range',
            icon: CalendarRange,
            description: 'Select a start and end date'
        },
        {
            type: 'email',
            label: 'Email',
            icon: Mail,
            description: 'Email address validation'
        },
        {
            type: 'phone',
            label: 'Phone Number',
            icon: Phone,
            description: 'Telephone number input'
        },
        {
            type: 'file',
            label: 'File Upload',
            icon: Upload,
            description: 'Allow users to upload files'
        },
        {
            type: 'url',
            label: 'URL',
            icon: LinkIcon,
            description: 'Validate input as a website link'
        }
    ];

    const handleSelectValue = (type: string) => {
        addField(type);
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                    <Plus className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Add Question</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 py-2">
                    {questionTypes.map((item) => (
                        <button
                            key={item.type}
                            onClick={() => handleSelectValue(item.type)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-left group"
                        >
                            <item.icon className="h-4 w-4 text-gray-500 group-hover:text-gray-900 shrink-0" />
                            <span className="text-sm text-gray-700 group-hover:text-gray-900">
                                {item.label}
                            </span>
                        </button>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
