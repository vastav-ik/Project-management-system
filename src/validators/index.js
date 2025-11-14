import { body } from "express-validator";

const userRegisterValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is invalid"),

        body("username")
            .trim()
            .notEmpty()
            .withMessage("Username is required")
            .isLowercase()
            .withMessage("Username must be lowercase")
            .isLength({ min: 3, max: 20 })
            .withMessage("Username must be between 3 and 20 characters"),

        body("password")
            .trim()
            .notEmpty()
            .withMessage("Password is required")
            .isLength({ min: 6, max: 20 })
            .withMessage("Password must be between 6 and 20 characters"),
        body("fullName")
            .trim()
            .notEmpty()
            .withMessage("Full name is required")
            .isLength({ min: 3, max: 50 })
            .withMessage("Full name must be between 3 and 50 characters"),
    ];
};

const userLoginValidator = () => {
    return [
        body("email").optional().isEmail().withMessage("Email is invalid"),

        body("password").notEmpty().withMessage("Password is required"),
    ];
};

const userChangeCredentialsValidator = () => {
    return [
        body("currentpassword")
            .trim()
            .notEmpty()
            .withMessage("Password is required")
            .isLength({ min: 6, max: 20 })
            .withMessage("Password must be between 6 and 20 characters"),
    ];
};

const userForgotPasswordValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is invalid"),
    ];
};

const userResetPasswordValidator = () => {
    return [
        body("newpassword")
            .trim()
            .notEmpty()
            .withMessage("Password is required")
            .isLength({ min: 6, max: 20 })
            .withMessage("Password must be between 6 and 20 characters"),
    ];
};
export {
    userRegisterValidator,
    userLoginValidator,
    userChangeCredentialsValidator,
    userForgotPasswordValidator,
    userResetPasswordValidator,
};
