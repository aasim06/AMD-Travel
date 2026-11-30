"use client";

import { useEffect } from "react";

export default function RedirectToSignIn() {
  useEffect(() => {
    window.location.replace("/admin/signin");
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          Redirecting to sign in...
        </p>
      </div>
    </div>
  );
}
