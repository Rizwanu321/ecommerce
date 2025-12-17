import { Response } from 'express';
import { IUser } from '../models/User';

export const generateTokens = (user: IUser) => {
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();
  return { accessToken, refreshToken };
};

export const setTokenCookies = (res: Response, accessToken: string, refreshToken: string) => {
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