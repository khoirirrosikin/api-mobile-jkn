import crypto from "crypto";

export class EncryptionUtil {
    private static ALGORITHM = "aes-256-cbc";
    private static KEY = process.env.ENCRYPTION_KEY;
    private static IV_LENGTH = 16;

    static encrypt(text: string): string {
        const iv = crypto.randomBytes(this.IV_LENGTH);
        const key = crypto.createHash("sha256").update(this.KEY!).digest();
        const cipher = crypto.createCipheriv(
            this.ALGORITHM,
            Buffer.from(key),
            iv,
        );

        let encrypted = cipher.update(text);
        encrypted = Buffer.concat([encrypted, cipher.final()]);

        return iv.toString("hex") + ":" + encrypted.toString("hex");
    }

    static decrypt(text: string): string {
        const textParts = text.split(":");
        const iv = Buffer.from(textParts.shift()!, "hex");
        const key = crypto.createHash("sha256").update(this.KEY!).digest();
        const encryptedText = Buffer.from(textParts.join(":"), "hex");

        const decipher = crypto.createDecipheriv(
            this.ALGORITHM,
            Buffer.from(key),
            iv,
        );

        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);

        return decrypted.toString();
    }
}
