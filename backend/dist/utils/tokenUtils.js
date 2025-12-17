"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setTokenCookies = exports.generateTokens = void 0;
const generateTokens = (user) => {
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    return { accessToken, refreshToken };
};
exports.generateTokens = generateTokens;
const setTokenCookies = (res, accessToken, refreshToken) => {
    const accessTokenExpire = 15 * 60 * 1000; // 15 minutes
    const refreshTokenExpire = 30 * 24 * 60 * 60 * 1000; // 30 days
    res.cookie('accessToken', accessToken, {
        expires: new Date(Date.now() + accessTokenExpire),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    });
    res.cookie('refreshToken', refreshToken, {
        expires: new Date(Date.now() + refreshTokenExpire),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    });
};
exports.setTokenCookies = setTokenCookies;
