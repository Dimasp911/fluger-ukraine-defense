import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginRequest } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, EyeOff, Shield, AlertCircle, User, Lock, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { login, isLoading, user } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>("");

  const form = useForm<LoginRequest>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const onSubmit = async (data: LoginRequest) => {
    try {
      setError("");
      await login(data.username, data.password);
      setLocation("/");
    } catch (err: any) {
      setError(err.message || "Помилка входу в систему");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-20 w-20 bg-gradient-to-r from-ukrainian-blue to-ukrainian-yellow rounded-full flex items-center justify-center shadow-lg">
            <Shield className="text-white" size={32} />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">🇺🇦 Система Флюгер</h2>
          <p className="mt-2 text-sm text-gray-600">Захист неба України</p>
          <Alert className="mt-4 border-green-200 bg-green-50">
            <ShieldCheck className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700 font-medium">
              Безпечна авторизація відновлена
            </AlertDescription>
          </Alert>
        </div>

        <Card className="shadow-lg">
          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <User size={16} />
                        Ім'я користувача
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Введіть ім'я користувача"
                          className="focus:ring-2 focus:ring-ukrainian-blue focus:border-ukrainian-blue"
                          data-testid="input-username"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Lock size={16} />
                        Пароль
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type={showPassword ? "text" : "password"}
                            placeholder="Введіть пароль"
                            className="pr-10 focus:ring-2 focus:ring-ukrainian-blue focus:border-ukrainian-blue"
                            data-testid="input-password"
                          />
                          <button
                            type="button"
                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                            onClick={() => setShowPassword(!showPassword)}
                            data-testid="button-toggle-password"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                            ) : (
                              <Eye className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription data-testid="text-error">{error}</AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  className="w-full bg-ukrainian-blue hover:bg-blue-700 text-white py-3"
                  disabled={isLoading}
                  data-testid="button-login"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Вхід...
                    </>
                  ) : (
                    "Увійти в систему"
                  )}
                </Button>
              </form>
            </Form>

            <div className="text-center mt-4">
              <a href="#" className="text-sm text-ukrainian-blue hover:text-blue-700 transition-colors">
                Забули пароль?
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Security Features Panel */}
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-green-600" />
              Функції безпеки
            </h3>
            <div className="space-y-2 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Перевірка паролю відновлена</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>JWT токени з обмеженим терміном дії</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Захист від CSRF атак</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Контроль сесій користувачів</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
