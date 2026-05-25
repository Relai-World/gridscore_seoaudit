import React from 'react';
import { AlertCircle, Lock, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface ProgressiveAccessNoticeProps {
  currentPage: number;
  maxAllowedPage: number;
  isAuthenticated?: boolean;
}

export default function ProgressiveAccessNotice({ 
  currentPage, 
  maxAllowedPage,
  isAuthenticated = false 
}: ProgressiveAccessNoticeProps) {
  const isRestricted = currentPage > maxAllowedPage;
  
  if (!isRestricted && currentPage <= 3) {
    return null; // No notice needed for first 3 pages
  }
  
  // Warning when approaching limit
  if (currentPage >= maxAllowedPage - 1 && currentPage <= maxAllowedPage) {
    return (
      <Card className="mb-6 p-4 bg-amber-50 border-amber-200">
        <div className="flex items-start space-x-3">
          <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
          <div>
            <h3 className="font-semibold text-amber-900">
              {isAuthenticated ? 'Premium Content Ahead' : 'Sign In for More Properties'}
            </h3>
            <p className="text-sm text-amber-800 mt-1">
              {isAuthenticated 
                ? `You're viewing page ${currentPage} of ${maxAllowedPage}. Contact our sales team for unlimited access.`
                : `You can view up to page ${maxAllowedPage} without signing in. Create a free account to see more properties.`
              }
            </p>
            {!isAuthenticated && (
              <div className="mt-3 flex items-center space-x-3">
                <Button size="sm" className="bg-amber-600 hover:bg-amber-700">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
                <span className="text-sm text-amber-700">It's free!</span>
              </div>
            )}
          </div>
        </div>
      </Card>
    );
  }
  
  // Blocked access notice
  if (isRestricted) {
    return (
      <Card className="mb-6 p-6 bg-red-50 border-red-200">
        <div className="text-center">
          <Lock className="h-12 w-12 text-red-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-red-900 mb-2">
            Access Restricted
          </h3>
          <p className="text-red-800 mb-4">
            {isAuthenticated 
              ? 'You\'ve reached the maximum viewable pages. Please contact our sales team for unlimited access to all properties.'
              : 'Sign in to continue browsing more properties. It\'s free and takes less than a minute!'
            }
          </p>
          <div className="flex items-center justify-center space-x-3">
            {isAuthenticated ? (
              <Button className="bg-red-600 hover:bg-red-700">
                Contact Sales Team
              </Button>
            ) : (
              <>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Sign In to Continue
                </Button>
                <Button variant="outline">
                  Create Account
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>
    );
  }
  
  return null;
}