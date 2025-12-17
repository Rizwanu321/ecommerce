"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/server.ts (or index.ts)
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables FIRST, before any other imports
dotenv_1.default.config();
// Now import everything else
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const errorHandler_1 = require("./middleware/errorHandler");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const product_routes_1 = __importDefault(require("./routes/product.routes"));
const category_routes_1 = __importDefault(require("./routes/category.routes"));
const order_routes_1 = __importDefault(require("./routes/order.routes"));
const payment_routes_1 = __importDefault(require("./routes/payment.routes"));
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const admin_routes_1 = __importDefault(require("./routes/admin.routes"));
const cart_routes_1 = __importDefault(require("./routes/cart.routes"));
const analytics_routes_1 = __importDefault(require("./routes/analytics.routes"));
const settings_routes_1 = __importDefault(require("./routes/settings.routes"));
const carousel_routes_1 = __importDefault(require("./routes/carousel.routes"));
const highlights_routes_1 = __importDefault(require("./routes/highlights.routes"));
const scheduledJobs_1 = require("./utils/scheduledJobs");
const stockWebSocket_service_1 = require("./services/stockWebSocket.service");
// Verify environment variables are loaded
console.log("Environment check:", {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    STRIPE_KEY_EXISTS: !!process.env.STRIPE_SECRET_KEY,
    STRIPE_KEY_PREFIX: process.env.STRIPE_SECRET_KEY?.substring(0, 7),
    STRIPE_WEBHOOK_EXISTS: !!process.env.STRIPE_WEBHOOK_SECRET,
});
const app = (0, express_1.default)();
// Create HTTP server and Socket.IO
const httpServer = (0, http_1.createServer)(app);
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        credentials: true,
    },
});
// Initialize stock websocket service
new stockWebSocket_service_1.StockWebSocketService(io);
// Middleware
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false,
}));
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
}));
// Apply express.json() to all routes except stripe webhook
app.use((req, res, next) => {
    if (req.originalUrl === "/api/payment/webhook") {
        next();
    }
    else {
        express_1.default.json()(req, res, next);
    }
});
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
// Routes
app.use("/api/auth", auth_routes_1.default);
app.use("/api/products", product_routes_1.default);
app.use("/api/categories", category_routes_1.default);
app.use("/api/orders", order_routes_1.default);
app.use("/api/payment", payment_routes_1.default);
app.use("/api/users", user_routes_1.default);
app.use("/api/admin", admin_routes_1.default);
app.use("/api/cart", cart_routes_1.default);
app.use("/api/settings", settings_routes_1.default);
app.use("/api/admin/analytics", analytics_routes_1.default);
app.use("/api/carousel", carousel_routes_1.default);
app.use("/api/highlights", highlights_routes_1.default);
// Error handler
app.use(errorHandler_1.errorHandler);
// Connect to MongoDB and start server
mongoose_1.default
    .connect(process.env.MONGODB_URI)
    .then(async () => {
    console.log("Connected to MongoDB");
    // Initialize scheduled jobs
    (0, scheduledJobs_1.initializeScheduledJobs)();
    // Use httpServer.listen instead of app.listen for Socket.IO to work
    httpServer.listen(process.env.PORT || 5000, () => {
        console.log(`Server running on port ${process.env.PORT || 5000}`);
        console.log(`WebSocket server ready for connections`);
    });
})
    .catch((error) => {
    console.error("MongoDB connection error:", error);
    process.exit(1);
});
// Graceful shutdown
process.on("SIGTERM", () => {
    console.log("SIGTERM signal received: closing HTTP server");
    httpServer.close(() => {
        console.log("HTTP server closed");
        mongoose_1.default.connection
            .close()
            .then(() => {
            console.log("MongoDB connection closed");
            process.exit(0);
        })
            .catch((err) => {
            console.error("Error closing MongoDB connection:", err);
            process.exit(1);
        });
    });
});
// Also handle SIGINT (Ctrl+C)
process.on("SIGINT", () => {
    console.log("SIGINT signal received: closing HTTP server");
    httpServer.close(() => {
        console.log("HTTP server closed");
        mongoose_1.default.connection
            .close()
            .then(() => {
            console.log("MongoDB connection closed");
            process.exit(0);
        })
            .catch((err) => {
            console.error("Error closing MongoDB connection:", err);
            process.exit(1);
        });
    });
});
