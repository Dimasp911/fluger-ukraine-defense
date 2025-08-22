import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { 
  ShieldCheck, 
  Settings, 
  Users, 
  Eye, 
  ArrowLeft,
  ToggleLeft,
  ToggleRight,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Activity
} from "lucide-react";

interface SecurityLog {
  id: string;
  userId?: string;
  action: string;
  details: string;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  timestamp: string;
}

interface ActiveUser {
  id: string;
  username: string;
  ipAddress: string;
  isOnline: boolean;
}

export default function SecurityPanel() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: securityLogs } = useQuery<SecurityLog[]>({
    queryKey: ['/api/v1/security/logs'],
  });

  // Check if user has admin role
  if (!user?.roles.includes('admin')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <XCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Доступ заборонено</h3>
            <p className="text-gray-600 mb-4">У вас недостатньо прав для перегляду цієї сторінки.</p>
            <Button onClick={() => setLocation('/')} className="bg-ukrainian-blue">
              Повернутися на головну
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const authSettings = [
    {
      title: "Перевірка паролю",
      description: "Обов'язкова верифікація",
      enabled: true,
      critical: true
    },
    {
      title: "JWT токени",
      description: "Термін дії: 30 хв",
      enabled: true,
      critical: false
    },
    {
      title: "Quick-login endpoints",
      description: "Небезпечні маршрути",
      enabled: false,
      critical: true
    },
    {
      title: "WebSocket авторизація",
      description: "Перевірка токенів",
      enabled: true,
      critical: false
    }
  ];

  const activeUsers: ActiveUser[] = [
    {
      id: "1",
      username: user?.username || "admin",
      ipAddress: "192.168.1.100",
      isOnline: true
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex items-center gap-4">
          <Button 
            variant="ghost" 
            onClick={() => setLocation('/')}
            className="flex items-center gap-2"
            data-testid="button-back"
          >
            <ArrowLeft size={16} />
            Назад
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <ShieldCheck className="text-blue-600" size={32} />
              Панель безпеки
            </h1>
            <p className="text-gray-600 mt-2">Управління авторизацією та контроль доступу</p>
          </div>
        </div>

        {/* Authentication Configuration */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="text-gray-600" size={20} />
                Налаштування авторизації
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {authSettings.map((setting, index) => (
                  <div 
                    key={index}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      setting.enabled 
                        ? setting.critical 
                          ? 'bg-green-50 border-green-200' 
                          : 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                    }`}
                    data-testid={`setting-${setting.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div>
                      <p className="font-medium text-gray-900">{setting.title}</p>
                      <p className="text-sm text-gray-600">{setting.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {setting.enabled ? (
                        <>
                          <ToggleRight className="text-green-500" size={24} />
                          <span className="text-green-600 font-medium">
                            {setting.title === "Quick-login endpoints" ? "Вимкнено" : "Увімкнено"}
                          </span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="text-red-500" size={24} />
                          <span className="text-red-600 font-medium">Вимкнено</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="text-gray-600" size={20} />
                Активні користувачі
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {activeUsers.map((activeUser) => (
                  <div key={activeUser.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="h-8 w-8 bg-ukrainian-blue rounded-full flex items-center justify-center">
                        <Users className="text-white" size={14} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900" data-testid={`user-${activeUser.username}`}>
                          {activeUser.username}
                        </p>
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                          <MapPin size={12} />
                          {activeUser.ipAddress}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-green-100 text-green-800">
                        <Activity size={10} className="mr-1" />
                        Онлайн
                      </Badge>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-red-600 hover:text-red-800 hover:bg-red-50"
                        data-testid={`logout-user-${activeUser.username}`}
                      >
                        Вийти
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Security Logs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="text-gray-600" size={20} />
              Логи безпеки
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Час
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Користувач
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Дія
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      IP адреса
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Статус
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {securityLogs?.map((log) => (
                    <tr key={log.id} data-testid={`log-${log.id}`}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center gap-2">
                        <Clock size={12} />
                        {new Date(log.timestamp).toLocaleTimeString('uk-UA')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {log.userId ? user?.username : 'unknown'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {log.action === 'LOGIN_SUCCESS' ? 'Вхід в систему' : 
                         log.action === 'LOGIN_FAILED' ? 'Спроба входу' : 
                         log.action === 'LOGOUT' ? 'Вихід з системи' : log.action}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center gap-2">
                        <MapPin size={12} />
                        {log.ipAddress}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge 
                          className={
                            log.success 
                              ? "bg-green-100 text-green-800" 
                              : "bg-red-100 text-red-800"
                          }
                        >
                          {log.success ? (
                            <>
                              <CheckCircle size={10} className="mr-1" />
                              Успішно
                            </>
                          ) : (
                            <>
                              <XCircle size={10} className="mr-1" />
                              Заблоковано
                            </>
                          )}
                        </Badge>
                      </td>
                    </tr>
                  )) || (
                    <tr>
                      <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                        Логи завантажуються...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
