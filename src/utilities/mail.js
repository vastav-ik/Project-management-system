import Mailgen from "mailgen";
import { act } from "react";

const emailVerification = (username, verificationURL) => {
    return {
        body: {
            name: username,
            intro: "Welcome to Project Camp! We're very excited to have you on board.",
            action: {
                instructions:
                    "To get started with Project Camp, please click here:",
                button: {
                    color: "#22BC66",
                    text: "Confirm your email",
                    link: verificationURL,
                },
            },
            outro: "Need help, or have questions? Just reply to this email, we'd love to help.",
        },
    };
};

const forgotPassword = (username, resetURL) => {
    return {
        body: {
            name: username,
            intro: "Forgot your password? No problem! Just click the button below to reset it.",
            action: {
                instructions: "To reset your password, click here:",
                button: {
                    color: "#22BC66",
                    text: "Reset your password",
                    link: resetURL,
                },
            },
            outro: "Need help, or have questions? Just reply to this email, we'd love to help.",
        },
    };
};

export { emailVerification, forgotPassword };
