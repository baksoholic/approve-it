export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string;
    role?: {
        id: number;
        name: string;
        key: string;
    };
    role_id?: number;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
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
