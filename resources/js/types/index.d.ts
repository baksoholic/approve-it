export interface Role {
    id: number;
    name: string;
    key: string;
}

export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string;
    role?: Role;
    role_id?: number;
    google_id?: string | null;
    avatar?: string | null;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
        badges?: {
            pending_approvals: number;
            pending_processing: number;
        };
    };
    flash: {
        success?: string;
        error?: string;
        warning?: string;
    };
    config: {
        max_upload_size: number;
    };
    errors: Partial<Record<string, string>>;
};

export interface PaginatedData<T> {
    data: T[];
    links: {
        url: string | null;
        label: string;
        active: boolean;
    }[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
}

export interface Session {
    agent: {
        is_desktop: boolean;
        platform: string;
        browser: string;
    };
    ip_address: string;
    is_current_device: boolean;
    last_active: string;
}
