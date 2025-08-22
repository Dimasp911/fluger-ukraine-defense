import { useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Lock, AlertTriangle } from "lucide-react";

export default function QuickLoginPage() {
  const [, setLocation] = useLocation();

  // Immediately redirect to secure login
  useEffect(() => {
    setLocation('/login');
  }, [setLocation]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-700 to-red-500 p-4">
      <div className="max-w-md mx-auto pt-20">
        <Card className="shadow-2xl border-0">
          <CardContent className="p-8 text-center">
            <div className="mb-6">
              <div className="h-16 w-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="text-white" size={24} />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                🇺🇦 Система Флюгер
              </h1>
              <p className="text-gray-600">
                Безпека системи захищена
              </p>
            </div>

            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <strong>КРИТИЧНА УРАЗЛИВІСТЬ УСУНЕНА</strong>
                <br />
                Швидкий вхід без автентифікації заблоковано з міркувань безпеки.
                <br />
                Використовуйте безпечну форму входу.
              </AlertDescription>
            </Alert>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-center text-sm text-gray-600">
                <Lock className="mr-2 h-4 w-4" />
                Перенаправлення на безпечну авторизацію...
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}