import { OAuthCallback } from '../features/auth/components/OAuthCallback';
import React from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import ForgotPasswordPage from '../pages/auth/forgot-password/page';
import ResetPasswordPage from '../pages/auth/reset-password/page';
import ProfilePage from '../pages/account/profile/page';
import LoginPage from '../pages/auth/login/page';
import RegisterPage from '../pages/auth/register/page';

/**
 * Registers customer authentication routes and preserves `/login` and `/register` aliases.
 */
export const authRoutes: RouteObject[] = [
  { path: '/auth/oauth/callback', Component: OAuthCallback },
  { path: '/auth/forgot-password', Component: ForgotPasswordPage },
  { path: '/auth/reset-password', Component: ResetPasswordPage },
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
