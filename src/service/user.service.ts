import { LoginUserResponse } from "../model/user.model";
import { LoginHeaderRequest } from "../model/header.model";
import { JwtUtil } from "../utils/jwt.util";
import { EncryptionUtil } from "../utils/encrypt.util";
import { WebResponse } from "../model/web.model";

export class UserService {
    static async login(
        req: LoginHeaderRequest,
    ): Promise<WebResponse<LoginUserResponse>> {
        const { username } = req;
        const payload = EncryptionUtil.encrypt(username);
        const token = (await JwtUtil.createJWTToken(payload)) as string;

        const response: WebResponse<LoginUserResponse> = {
            response: {
                token: token,
            },
            metadata: {
                message: "OK",
                code: 200,
            },
        };

        return response;
    }
}
