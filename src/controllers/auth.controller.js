import { User } from "../models/user.model.js";
import { ApiError } from "../utilities/Api-error.js";
import { asyncHandler } from "../utilities/asynchandler.js";
import { emailVerification, sendEmail } from "../utilities/mail.js";
import { ApiResponse } from "../utilities/apiresponse.js";

import jwt from "jsonwebtoken";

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
        user.generateTemporaryToken();

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({ validateBeforeSave: false });

    await sendEmail({
        email: user.email,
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

const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        throw new ApiError(400, "Email and password are required");
    }

    // FIXED: Model name MUST be capital U
    const user = await User.findOne({ email });

    if (!user) {
        throw new ApiError(400, "User does not exist");
    }

    const isPassCorrect = await user.isPassCorrect(password);

    if (!isPassCorrect) {
        throw new ApiError(400, "Password is incorrect");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
        user._id,
    );

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificatonExpiry",
    );

    return res
        .status(200)
        .cookie("accessToken", accessToken, { httpOnly: true, secure: true })
        .cookie("refreshToken", refreshToken, { httpOnly: true, secure: true })
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken,
                },
                "User Logged In Successfully",
            ),
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                refreshToken: "",
            },
        },
        {
            new: true,
        },
    );
    const options = {
        httpOnly: true,
        secure: true,
    };
    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new ApiResponse(200, {}, "User Logged out"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(
            new ApiResponse(200, req.user, "Current user fetched successfully"),
        );
});
const verifyEmail = asyncHandler(async (req, res) => {
    const { verificationToken } = req.params;

    if (!verificationToken) {
        throw new ApiError(400, "Verification token is required");
    }
    let hashedToken = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: { $gt: Date.now() },
    });

    if (!user) {
        throw new ApiError(400, "Invalid verification token");
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;

    await user.save({ validateBeforeSave: false });

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                isEmailVerified: user.isEmailVerified,
            },
            "Email verified successfully",
        ),
    );
});

const resendEmailVerification = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    if (user.isEmailVerified) {
        throw new ApiError(409, "Email is already verified");
    }

    const unhashedToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
        .createHash("sha256")
        .update(unhashedToken)
        .digest("hex");

    const tokenExpiry = Date.now() + 20 * 60 * 1000; // 20 min

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({ validateBeforeSave: false });

    resendEmailVerification(user.email, unhashedToken);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Verification link has been sent to your email",
            ),
        );
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken =
        req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Refresh token is required");
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET,
        );

        const user = await User.findById(decodedToken?._id).select(
            "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
        );

        if (!user) {
            throw new ApiError(401, "Invalid refresh token");
        }
        if (user.refreshToken !== incomingRefreshToken) {
            throw new ApiError(401, "Refresh token is expired");
        }

        const options = {
            httpOnly: true,
            secure: true,
        };
        const { accessToken, refreshToken } =
            await generateAccessAndRefreshToken(user._id);

        user.refreshToken = newRefreshToken;
        await user.save({ validateBeforeSave: false });

        return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", refreshToken, options)
            .json(
                new ApiResponse(
                    200,
                    {
                        accessToken,
                        refreshToken,
                    },
                    "Access token refreshed successfully",
                ),
            );
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            throw new ApiError(401, "Refresh token is expired");
        } else {
            throw new ApiError(401, "Invalid refresh token");
        }
    }
});

const forgotPassRequest = asyncHandler(async (req, res) => {
    const { email } = req.body;

    await User.findOne({ email }).then((user) => {
        if (!user) {
            throw new ApiError(404, "User not found");
        }
        const { unhashedToken, hashedToken, tokenExpiry } =
            user.generateTemporaryToken();

        user.passwordResetToken = hashedToken;
        user.passwordResetExpiry = tokenExpiry;

        sendEmail({
            email,
            subject: "Password Reset",
            mailgenContent: {
                body: {
                    name: user.name,
                    intro: "You have requested to reset your password. Click the button below to reset it.",
                    action: {
                        instructions: "To reset your password, click here:",
                        button: {
                            color: "#22BC66",
                            text: "Reset your password",
                            link: `${req.protocol}://${req.get("host")}/api/v1/users/verify-email${unhashedToken}`,
                        },
                    },
                    outro: "Need help, or have questions? Just reply to this email, we'd love to help.",
                },
            },
        });
    });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Verification link has been sent to your email",
            ),
        );
});

const resetForgotPassword = asyncHandler(async (req, res) => {
    const { resetToken } = req.params;
    const { newPassword } = req.body;

    let hashedToken;
    try {
        hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");
    } catch (error) {
        throw new ApiError(400, "Invalid reset token");
    }

    await User.findOne({
        forgotPassToken: hashedToken,
        forgotPassExpiry: { $gt: Date.now() },
    }).then((user) => {
        if (!user) {
            throw new ApiError(489, "Invalid reset token");
        }
        if (user.forgotPassExpiry < Date.now()) {
            throw new ApiError(400, "Reset token is expired");
        }

        user.password = newPassword;
        user.forgotPassToken = null;
        user.forgotPassExpiry = null;

        user.save().then(() => {
            return res
                .status(200)
                .json(
                    new ApiResponse(
                        200,
                        {},
                        "Password has been reset successfully",
                    ),
                );
        });
    });
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const { _id } = req.user;

    await User.findById(_id).then(async (user) => {
        if (user.isPassCorrect(currentPassword)) {
            user.password = newPassword;
            await user.save();
            return res
                .status(200)
                .json(
                    new ApiResponse(
                        200,
                        {},
                        "Password has been changed successfully",
                    ),
                );
        }
        throw new ApiError(400, "Current password is incorrect");
    });
});

export {
    registerUser,
    login,
    logoutUser,
    getCurrentUser,
    verifyEmail,
    resendEmailVerification,
    refreshAccessToken,
    forgotPassRequest,
    resetForgotPassword,
    changeCurrentPassword,
};
