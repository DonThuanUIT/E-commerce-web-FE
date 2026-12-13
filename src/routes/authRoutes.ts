import React from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import LoginPage from '../pages/auth/login/page';
import RegisterPage from '../pages/auth/register/page';

/**
 * Registers customer authentication routes and preserves `/login` and `/register` aliases.
 */
export const authRoutes: RouteObject[] = [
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
