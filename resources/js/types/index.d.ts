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
    unit?: {
        id: number;
        name: string;
    };
    unit_id?: number;
    department?: {
        id: number;
        name: string;
    };
    department_id?: number;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
};
