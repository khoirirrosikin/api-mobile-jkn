import crypto from "crypto";
import { logger } from "../application/logging";

type generateBpjsSignatureParams = {
    consId: string;
    secretKey: string;
    timestamp: string;
};

type FetchBpjsParams = {
    endpoint: string;
    method: "GET" | "POST" | "PUT" | "DELETE";
    body?: any;
};

export class BpjsUtil {
    private static bpjsUrl: string = process.env.BPJS_BASE_URL as string;
    private static consId: string = process.env.BPJS_CONS_ID as string;
    private static secretKey: string = process.env.BPJS_SECRET_KEY as string;
    private static userKey: string = process.env.BPJS_USER_KEY as string;

    static generateBpjsSignature = ({
        consId,
        secretKey,
        timestamp,
    }: generateBpjsSignatureParams) => {
        const message = `${consId}&${timestamp}`;
        const signature = crypto
            .createHmac("sha256", secretKey)
            .update(message);

        return signature.digest("base64");
    };

    static fetchBpjs = async ({ endpoint, method, body }: FetchBpjsParams) => {
        const MAX_TIMEOUT = 15_000;
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const signature = this.generateBpjsSignature({
            consId: this.consId,
            secretKey: this.secretKey,
            timestamp,
        });

        const headers = {
            "x-cons-id": this.consId,
            "x-timestamp": timestamp,
            "x-signature": signature,
            user_key: this.userKey,
            "Content-Type": "application/json",
        };

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), MAX_TIMEOUT);

        try {
            const res = await fetch(`${this.bpjsUrl}${endpoint}`, {
                headers,
                method,
                body,
                signal: controller.signal,
            });

            const data = await res.json();
            const metadata = data?.metaData ?? data?.metadata;

            return {
                code: metadata?.code,
                message: metadata?.message,
            };
        } finally {
            clearTimeout(timeoutId);
        }
    };
}
