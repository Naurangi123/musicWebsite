import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen studio-panel    flex flex-col items-center justify-center px-6">
      <div className="text-center space-y-6">
        <div className="text-7xl animate-pulse studio-error">🚫</div>
        <h1 className="text-4xl md:text-5xl font-extrabold studio-text tracking-tight">
          404 - Page Not Found
        </h1>
        <p className="studio-muted text-lg max-w-xl mx-auto">
          Oops! The page you're looking for doesn't exist or has been moved. Let’s get you back on track.
        </p>
        <Link
          to="/"
          className="inline-block mt-6 studio-action hover:studio-action studio-text font-bold py-3 px-6 rounded-lg transition-all duration-300"
        >
          🔙 Back to Home
        </Link>
      </div>
    </div>
  );
}
