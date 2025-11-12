import { User } from "../models/user.model";
import { ApiError } from "../errors/api.error";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utilities/asynchandler";
import { emailVerification, sendEmail } from "../utilities/mail";
import { ApiResponse } from "../utilities/apiresponse";

const generateAccessAndRefreshToken = async (userID) => {
    try {
        const user = await User.findById(userID);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });
        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(
            500,
            "Something went wrong while generating access token",
        );
    }
};

const registerUser = asyncHandler(async (req, res) => {
    const { email, username, password, role } = req.body;

    const exsitingUser = await User.findOne({
        $or: [{ username }, { email }],
    });
    if (exsitingUser) {
        throw new ApiError(409, "Username or the email already exists");
    }

    const user = await User.create({
        email,
        password,
        username,
        isEmailVerified: false,
    });

    const { unhashedToken, hashedToken, tokenExpiry } =
        userSchema.methods.generateTemporaryToken();

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({ validateBeforeSave: false });

    await sendEmail({
        email: user?.email,
        subject: "Please Verify your Email",
        mailgenContent: emailVerification(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`,
        ),
    });

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificatonExpiry",
    );
    if (!createdUser) {
        throw new ApiError(
            500,
            "Something went wrong while registering the user",
        );
    }
    return res
        .status(201)
        .json(
            new ApiResponse(
                200,
                { user: createdUser },
                "User Registered successfully and verification link has been sent to your email",
            ),
        );
});

export { registerUser };
