import React, { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps): React.ReactElement | null {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation('/login');
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-ukrainian-blue" />
            <p className="mt-4 text-gray-600">Завантаження...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to login
  }

  if (requiredRole && !user.roles.includes(requiredRole)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Доступ заборонено</h3>
            <p className="text-gray-600 mb-4">У вас недостатньо прав для перегляду цієї сторінки.</p>
            <button 
              onClick={() => setLocation('/')}
              className="bg-ukrainian-blue text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              Повернутися на головну
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
