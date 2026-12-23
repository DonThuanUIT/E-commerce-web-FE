import React from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import ForgotPasswordPage from '../pages/auth/forgot-password/page';
import ResetPasswordPage from '../pages/auth/reset-password/page';
import ProfilePage from '../pages/account/profile/page';
import VerifyEmailPage from '../pages/auth/verify-email/page';
import OAuthCallbackPage from '../pages/auth/oauth/callback/page';
import LoginPage from '../pages/auth/login/page';
import RegisterPage from '../pages/auth/register/page';

/**
 * Registers customer authentication routes and preserves `/login` and `/register` aliases.
 */
export const authRoutes: RouteObject[] = [
  { path: '/auth/forgot-password', Component: ForgotPasswordPage },
  { path: '/auth/reset-password', Component: ResetPasswordPage },
  { path: '/auth/verify-email', Component: VerifyEmailPage },
  { path: '/auth/oauth/callback', Component: OAuthCallbackPage },
  { path: '/account/profile', Component: ProfilePage },
  { path: '/auth/login', Component: LoginPage },
  { path: '/auth/register', Component: RegisterPage },
  {
    path: '/login',
    element: React.createElement(Navigate, {
      to: '/auth/login',
      replace: true,
    }),
  },
  {
    path: '/register',
    element: React.createElement(Navigate, {
      to: '/auth/register',
      replace: true,
    }),
  },
];
