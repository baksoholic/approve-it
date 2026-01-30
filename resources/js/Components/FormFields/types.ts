import { FormField } from '@/types/forms';

export interface BaseFieldProps {
    field: FormField | any; // Using any to accommodate FormFieldData from builder which might slightly differ
    value?: any;
    onChange?: (value: any) => void;
    mode: 'edit' | 'preview' | 'read'; // edit = user filling, preview = builder, read = viewing submission
    error?: string;
}
