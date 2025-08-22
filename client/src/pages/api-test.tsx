import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { 
  TestTube, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Zap, 
  Database,
  Shield,
  Activity,
  Code
} from "lucide-react";

interface TestResult {
  name: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  duration?: number;
  data?: any;
}

export default function ApiTestPage() {
  const [tests, setTests] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const updateTest = (index: number, updates: Partial<TestResult>) => {
    setTests(prev => prev.map((test, i) => 
      i === index ? { ...test, ...updates } : test
    ));
  };

  const runTests = async () => {
    setIsRunning(true);
    const testCases: Omit<TestResult, 'status' | 'message' | 'duration'>[] = [
      { name: "Тест підключення до API" },
      { name: "Тест логіну з правильними даними" },
      { name: "Тест логіну з неправильними даними" },
      { name: "Тест отримання інформації користувача" },
      { name: "Тест статистики dashboard" },
    ];

    // Initialize tests
    setTests(testCases.map(test => ({
      ...test,
      status: 'pending' as const,
      message: 'Очікування...'
    })));

    // Test 1: API Connection
    try {
      const start = Date.now();
      const response = await fetch('/api/v1/dashboard/stats', { method: 'GET' });
      const duration = Date.now() - start;
      
      if (response.status === 401) {
        updateTest(0, {
          status: 'success',
          message: 'API відповідає (401 очікується без авторизації)',
          duration
        });
      } else {
        updateTest(0, {
          status: 'success',
          message: `API відповідає (статус: ${response.status})`,
          duration
        });
      }
    } catch (error) {
      updateTest(0, {
        status: 'error',
        message: `Помилка підключення: ${error}`
      });
    }

    // Test 2: Successful Login
    try {
      const start = Date.now();
      const response = await apiRequest('POST', '/api/v1/auth/login', {
        username: 'admin',
        password: 'admin123'
      });
      const duration = Date.now() - start;
      const data = await response.json();
      
      // Store token for next tests
      localStorage.setItem('test_token', data.access_token);
      
      updateTest(1, {
        status: 'success',
        message: `Логін успішний! Токен отримано. (${duration}ms)`,
        duration,
        data: data.user_info
      });
    } catch (error: any) {
      updateTest(1, {
        status: 'error',
        message: `Помилка логіну: ${error.message}`
      });
    }

    // Test 3: Failed Login
    const startTest3 = Date.now();
    try {
      await apiRequest('POST', '/api/v1/auth/login', {
        username: 'admin',
        password: 'wrong_password'
      });
      const duration = Date.now() - startTest3;
      
      updateTest(2, {
        status: 'error',
        message: 'Помилка: Логін з неправильним паролем не повернув помилку'
      });
    } catch (error: any) {
      const duration = Date.now() - startTest3;
      if (error.message.includes('401')) {
        updateTest(2, {
          status: 'success',
          message: `Правильно заблокував неправильний пароль (${duration}ms)`,
          duration
        });
      } else {
        updateTest(2, {
          status: 'error',
          message: `Неочікувана помилка: ${error.message}`
        });
      }
    }

    // Test 4: Get User Info
    try {
      const start = Date.now();
      const response = await apiRequest('GET', '/api/v1/auth/me');
      const duration = Date.now() - start;
      const data = await response.json();
      
      updateTest(3, {
        status: 'success',
        message: `Інформація користувача отримана (${duration}ms)`,
        duration,
        data
      });
    } catch (error: any) {
      updateTest(3, {
        status: 'error',
        message: `Помилка: ${error.message}`
      });
    }

    // Test 5: Dashboard Stats
    try {
      const start = Date.now();
      const response = await apiRequest('GET', '/api/v1/dashboard/stats');
      const duration = Date.now() - start;
      const data = await response.json();
      
      updateTest(4, {
        status: 'success',
        message: `Статистика отримана (${duration}ms)`,
        duration,
        data
      });
    } catch (error: any) {
      updateTest(4, {
        status: 'error',
        message: `Помилка: ${error.message}`
      });
    }

    setIsRunning(false);
  };

  const getTestIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="text-green-600" size={20} />;
      case 'error':
        return <XCircle className="text-red-600" size={20} />;
      default:
        return <Clock className="text-yellow-600" size={20} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <TestTube className="text-ukrainian-blue" size={32} />
            🇺🇦 Тестування API Флюгер
          </h1>
          <p className="text-gray-600">
            Перевірка функціональності API та системи авторизації
          </p>
        </div>

        {/* Test Controls */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="text-blue-600" size={20} />
              Керування тестами
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 items-center">
              <Button
                onClick={runTests}
                disabled={isRunning}
                className="bg-ukrainian-blue hover:bg-blue-700"
                data-testid="button-run-tests"
              >
                {isRunning ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Виконання тестів...
                  </>
                ) : (
                  <>
                    <TestTube className="mr-2" size={18} />
                    Запустити всі тести
                  </>
                )}
              </Button>
              
              {tests.length > 0 && (
                <Badge variant="outline" className="text-sm">
                  {tests.filter(t => t.status === 'success').length} / {tests.length} пройдено
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Test Results */}
        {tests.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="text-green-600" size={20} />
                Результати тестів
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {tests.map((test, index) => (
                <Alert key={index} className={`
                  ${test.status === 'success' ? 'border-green-200 bg-green-50' :
                    test.status === 'error' ? 'border-red-200 bg-red-50' :
                    'border-yellow-200 bg-yellow-50'}
                `}>
                  {getTestIcon(test.status)}
                  <AlertDescription>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium text-gray-900">{test.name}</div>
                        <div className="text-sm mt-1">{test.message}</div>
                        {test.data && (
                          <details className="mt-2">
                            <summary className="text-xs text-gray-500 cursor-pointer">
                              Показати дані
                            </summary>
                            <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-x-auto">
                              {JSON.stringify(test.data, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                      {test.duration && (
                        <Badge variant="outline" className="text-xs">
                          {test.duration}ms
                        </Badge>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Info Cards */}
        <div className="grid md:grid-cols-2 gap-6 mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="text-blue-600" size={20} />
                Інформація про тести
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-2">
              <p><strong>Логін:</strong> admin</p>
              <p><strong>Пароль:</strong> admin123</p>
              <p><strong>API базовий URL:</strong> /api/v1</p>
              <p><strong>Тестові endpoint'и:</strong></p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li>POST /auth/login</li>
                <li>GET /auth/me</li>
                <li>GET /dashboard/stats</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Code className="text-purple-600" size={20} />
                Системна інформація
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-2">
              <p><strong>Frontend:</strong> React + TypeScript</p>
              <p><strong>Backend:</strong> Express + JWT</p>
              <p><strong>База даних:</strong> In-Memory Storage</p>
              <p><strong>Авторизація:</strong> JWT Bearer Tokens</p>
              <p><strong>CORS:</strong> Дозволено для всіх origin'ів</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}