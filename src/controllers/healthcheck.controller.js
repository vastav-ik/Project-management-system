import { ApiResponse } from "../utilities/apiresponse.js";
import { asyncHandler } from "../utilities/asynchandler.js";
// const healthCheck = (req, res, next) => {
//     try {
//         res.status(200).json(
//             new ApiResponse(200, { message: "Server Running" }),
//         );
//     } catch (error) {
//         next(error);
//     }
// };

const healthCheck = asyncHandler(async (req, res) => {
    res.status(200).json(
        new ApiResponse(200, { message: "The server is running" }),
    );
});

export { healthCheck };
