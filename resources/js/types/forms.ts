export interface FormField {
    id: number;
    name: string;
    label: string;
    description?: string;
    type: 'text' | 'number' | 'checkbox' | 'file' | 'textarea' | 'url' | 'email' | 'phone' | 'datetime' | 'daterange';
    required: boolean;
    options: string[];
    order: number;
    // Multiple Select settings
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
    showTime?: boolean;
    dateFormat?: string;
    phoneCode?: string;
}

export interface Form {
    id: number;
    name: string;
    slug: string;
    description?: string;
    approval_type?: 'sequential' | 'parallel';
    processor_id?: number | null;
    processor?: { id: number; name: string; email: string; avatar?: string } | null;
    is_active?: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface FormWithFields extends Form {
    fields: FormField[];
}

export interface SubmissionFileLink {
    id: number;
    label: string;
    name: string;
    status: string;
    url: string;
    is_direct: boolean;
}

export interface Submission {
    id: number;
    user_id: number;
    created_at: string;
    status: 'pending' | 'approved' | 'rejected' | 'returned';
    processing_status?: 'pending' | 'completed' | 'returned' | null;
    processed_by?: number | null;
    processed_at?: string | null;
    processing_note?: string | null;
    processor?: { id: number; name: string; email: string; avatar?: string } | null;
    subject?: string | null;
    form: Form;
    approvals: any[]; // Define Approval type strictly if possible
    user?: { id: number; name: string; email: string };
    current_step?: number;
    archived_at?: string | null;
    file_links?: SubmissionFileLink[];
}

export interface SubmissionValue {
    id: number;
    form_field_id: number;
    value: string; // JSON string or simple value
    field: FormField;
    created_at: string;
    updated_at: string;
}

export interface Approval {
    id: number;
    user: { id: number; name: string; email: string; avatar?: string };
    status: 'pending' | 'approved' | 'rejected' | 'returned';
    note?: string;
    order: number;
    updated_at: string;
    can_revert?: boolean;
}

export interface ActivityLog {
    id: number;
    user: { id: number; name: string; email?: string };
    action: string;
    description: string;
    created_at: string;
}

export interface SubmissionDetail extends Submission {
    form: FormWithFields;
    values: SubmissionValue[];
    approvals: Approval[];
    logs: ActivityLog[];
    user: { id: number; name: string; email: string };
}

export interface IncomingApproval {
    id: number;
    submission: {
        id: number;
        subject?: string | null;
        user: { name: string };
        form: { name: string };
        created_at: string;
        values: { value: string; field: { label: string; type: string } }[];
        file_links?: SubmissionFileLink[];
    };
    status: 'pending' | 'approved' | 'rejected';
    order: number;
}
