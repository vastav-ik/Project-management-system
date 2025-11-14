import { User } from "../models/user.model.js";
import { asyncHandler } from "../utilities/asynchandler.js";
import { ApiError } from "../utilities/Api-error.js";
import jwt from "jsonwebtoken";

export const verifyJWT = asyncHandler(
    async (requestAnimationFrame, res, next) => {
        const token =
            req.cookies?.accessToken ||
            req.header("Authorization")?.replace("Bearer", "");

        if (!token) {
            throw new ApiError(401, "Unauthorised Token request");
        }

        try {
            const decodedToken = jwt.verify(
                token,
                process.env.ACCESS_TOKEN_SECRET,
            );

            const user = await User.findById(decodedToken?._id).select(
                "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
            );

            if (!user) {
                throw new ApiError(401, "Invalid Access token");
            }
            req.user = user;
            next();
            throw new ApiError(401, "Invalid Access token");
        } catch (error) {}
    },
);
