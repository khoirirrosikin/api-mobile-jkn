export type WebResponse<T = null> = {
    response?: T;
    metadata: {
        message: string;
        code: number;
    };
};
