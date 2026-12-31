export interface FormFieldData {
    id: string;
    label: string;
    description?: string;
    type: 'text' | 'number' | 'checkbox' | 'file' | 'textarea' | 'url' | 'email' | 'phone' | 'datetime' | 'daterange';
    required: boolean;
    options: string[];
    // Multiple Select specific settings
    multipleSelection?: boolean;
    selectionType?: 'unlimited' | 'exact' | 'range';
    exactNumber?: number;
    rangeMin?: number;
    rangeMax?: number;
    randomize?: boolean;
    hasOtherOption?: boolean;
    // Text and Number validation settings
    minLength?: number;
    maxLength?: number;
    minNumber?: number;
    maxNumber?: number;
    // Date/Time specific settings
    showTime?: boolean;
    dateFormat?: string; // e.g., 'MM/DD/YYYY', 'DD-MM-YYYY', 'YYYY.MM.DD'
    phoneCode?: string; // e.g., '+62'
}

export interface ApproverData {
    user_id: number;
    order: number;
}

export interface FormData {
    name: string;
    description: string;
    approval_type: 'sequential' | 'parallel';
    processor_id?: number | null;
    fields: FormFieldData[];
    approvers: ApproverData[];
}
