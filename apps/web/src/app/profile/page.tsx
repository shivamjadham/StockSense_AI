'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../lib/store';
import { logoutUser } from '../../lib/slices/authSlice';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SampleDataBanner } from '../../components/ui/SampleDataBanner';
import { api } from '../../lib/api';
import {
  User,
  Mail,
  Shield,
  Calendar,
  LogOut,
  Database,
  Lock,
  Layers,
} from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore API logout error
    }
    dispatch(logoutUser());
    router.push('/login');
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <SampleDataBanner />

        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">User Profile</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Manage your account credentials and examine local system security settings
          </p>
        </div>

        {/* Profile Details Card */}
        <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-gray-800">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-brand-500/20">
                {user?.fullName?.charAt(0) || 'U'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{user?.fullName || 'Investor'}</h2>
                <p className="text-xs text-gray-400 mt-0.5">{user?.email || 'user@local'}</p>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950 border border-emerald-800 text-emerald-300">
                  <Shield className="w-3 h-3" />
                  <span>Role: {user?.role || 'USER'}</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-950/40 hover:bg-red-900/50 text-red-400 hover:text-red-300 border border-red-900/50 rounded-lg text-sm font-medium transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Account Information Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6">
            <div className="p-4 rounded-xl bg-navy-950 border border-gray-800/80">
              <div className="text-xs text-gray-400 flex items-center gap-2 mb-1">
                <User className="w-4 h-4 text-brand-400" />
                <span>Full Name</span>
              </div>
              <div className="text-sm font-semibold text-white">{user?.fullName}</div>
            </div>

            <div className="p-4 rounded-xl bg-navy-950 border border-gray-800/80">
              <div className="text-xs text-gray-400 flex items-center gap-2 mb-1">
                <Mail className="w-4 h-4 text-brand-400" />
                <span>Email Address</span>
              </div>
              <div className="text-sm font-semibold text-white">{user?.email}</div>
            </div>

            <div className="p-4 rounded-xl bg-navy-950 border border-gray-800/80">
              <div className="text-xs text-gray-400 flex items-center gap-2 mb-1">
                <Shield className="w-4 h-4 text-brand-400" />
                <span>User Role</span>
              </div>
              <div className="text-sm font-semibold text-white">{user?.role || 'USER'}</div>
            </div>

            <div className="p-4 rounded-xl bg-navy-950 border border-gray-800/80">
              <div className="text-xs text-gray-400 flex items-center gap-2 mb-1">
                <Calendar className="w-4 h-4 text-brand-400" />
                <span>Member Since</span>
              </div>
              <div className="text-sm font-semibold text-white">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Active session'}
              </div>
            </div>
          </div>
        </div>

        {/* Security Architecture Details (Educational & Technical) */}
        <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400" />
            <span>Level 1 Security Architecture</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-navy-950 rounded-lg border border-gray-800">
              <div className="font-semibold text-gray-200 mb-1">Password Hashing</div>
              <p className="text-gray-400 leading-relaxed">
                Passwords are salted and securely hashed using bcrypt (10 rounds). Plaintext passwords are never stored.
              </p>
            </div>

            <div className="p-3.5 bg-navy-950 rounded-lg border border-gray-800">
              <div className="font-semibold text-gray-200 mb-1">JWT Dual-Token Auth</div>
              <p className="text-gray-400 leading-relaxed">
                Short-lived access tokens (15m) and cryptographically hashed refresh tokens (7d) enable secure session renewal.
              </p>
            </div>

            <div className="p-3.5 bg-navy-950 rounded-lg border border-gray-800">
              <div className="font-semibold text-gray-200 mb-1">Data Isolation</div>
              <p className="text-gray-400 leading-relaxed">
                Watchlists and portfolio data are strictly bound to user IDs in PostgreSQL with Prisma ORM cascade deletion.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
