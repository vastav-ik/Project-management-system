import { ApiResponse } from "../utilities/apiresponse.js";

const healthCheck = (req, res) => {
    try {
        res.status(200).json(
            new ApiResponse(200, { message: "Server Running" }),
        );
    } catch (error) {}
};

export { healthCheck };
