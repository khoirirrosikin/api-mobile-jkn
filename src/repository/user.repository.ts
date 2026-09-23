import { UserMjkn } from "@prisma/client";
import { prismaClient } from "../application/database";

export class UserRepository {
    static async findUser(
        username: string,
        password: string,
    ): Promise<UserMjkn | null> {
        const userKey = process.env.MJKN_USER_KEY as string;
        const passKey = process.env.MJKN_PASSWORD_KEY as string;

        const users = await prismaClient.$queryRaw<UserMjkn[]>`
            SELECT
                kd_pj AS kodePenjamin,
                CONVERT ( AES_DECRYPT( usere, ${userKey} ) USING utf8 ) AS username,
                CONVERT ( AES_DECRYPT( passworde, ${passKey} ) USING utf8 ) AS password
            FROM
                password_asuransi
            WHERE
                CONVERT ( AES_DECRYPT( usere, ${userKey} ) USING utf8 ) = ${username}
                AND CONVERT ( AES_DECRYPT( passworde, ${passKey} ) USING utf8 ) = ${password}
        `;

        return users[0] ?? null;
    }
}
