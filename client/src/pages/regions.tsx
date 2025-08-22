import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, AlertTriangle, Shield, Clock, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type RegionData } from "@shared/schema";

export default function RegionsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedRegion, setSelectedRegion] = useState<RegionData | null>(null);

  const { data: regions, isLoading } = useQuery<RegionData[]>({
    queryKey: ['/api/v1/regions'],
  });

  const updateRegionMutation = useMutation({
    mutationFn: async ({ id, status, threatLevel }: { id: string; status: string; threatLevel: string }) => {
      await apiRequest('PUT', `/api/v1/regions/${id}`, { status, threatLevel });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/regions'] });
      toast({
        title: "Успіх",
        description: "Статус регіону оновлено",
      });
      setSelectedRegion(null);
    },
    onError: (error: any) => {
      toast({
        title: "Помилка",
        description: error.message || "Не вдалося оновити статус регіону",
        variant: "destructive",
      });
    },
  });

  const getThreatBadgeColor = (level: string) => {
    switch (level) {
      case "critical": return "destructive";
      case "high": return "destructive";
      case "medium": return "default";
      case "low": return "secondary";
      default: return "outline";
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "critical": return "destructive";
      case "alert": return "destructive";
      case "active": return "default";
      case "safe": return "secondary";
      default: return "outline";
    }
  };

  const handleUpdateRegion = (status: string, threatLevel: string) => {
    if (!selectedRegion) return;
    updateRegionMutation.mutate({
      id: selectedRegion.id,
      status,
      threatLevel,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <MapPin className="animate-pulse mx-auto mb-4" size={48} />
          <p>Завантаження карти регіонів...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft size={16} className="mr-2" />
                  Назад
                </Button>
              </Link>
              <div className="flex items-center">
                <MapPin className="text-ukrainian-blue mr-3" size={24} />
                <h1 className="text-xl font-bold text-gray-900">Карта Регіонів України</h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{regions?.length || 0}</div>
              <p className="text-sm text-muted-foreground">Всього регіонів</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">
                {regions?.filter(r => r.status === "critical").length || 0}
              </div>
              <p className="text-sm text-muted-foreground">Критичний стан</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-600">
                {regions?.filter(r => r.status === "alert").length || 0}
              </div>
              <p className="text-sm text-muted-foreground">Під загрозою</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">
                {regions?.filter(r => r.status === "safe").length || 0}
              </div>
              <p className="text-sm text-muted-foreground">Безпечні</p>
            </CardContent>
          </Card>
        </div>

        {/* Regions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {regions?.map((region) => (
            <Card key={region.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{region.name}</CardTitle>
                  <div className="flex flex-col gap-2">
                    <Badge variant={getStatusBadgeColor(region.status)}>
                      {region.status === "critical" && "Критично"}
                      {region.status === "alert" && "Тривога"}
                      {region.status === "active" && "Активно"}
                      {region.status === "safe" && "Безпечно"}
                    </Badge>
                    <Badge variant={getThreatBadgeColor(region.threatLevel)}>
                      {region.threatLevel === "critical" && "Критична загроза"}
                      {region.threatLevel === "high" && "Висока загроза"}
                      {region.threatLevel === "medium" && "Середня загроза"}
                      {region.threatLevel === "low" && "Низька загроза"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Сповіщення:</span>
                    <div className="flex items-center">
                      <AlertTriangle size={16} className="mr-1 text-orange-500" />
                      <span className="font-medium">{region.alerts}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Координати:</span>
                    <span className="text-sm font-mono">
                      {region.lat.toFixed(4)}, {region.lng.toFixed(4)}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Оновлено:</span>
                    <div className="flex items-center">
                      <Clock size={14} className="mr-1 text-gray-400" />
                      <span className="text-sm">
                        {new Date(region.lastUpdate).toLocaleTimeString('uk-UA')}
                      </span>
                    </div>
                  </div>
                </div>
                
                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-4"
                      onClick={() => setSelectedRegion(region)}
                      data-testid={`button-edit-${region.id}`}
                    >
                      <Shield size={16} className="mr-2" />
                      Оновити Статус
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Оновити статус: {selectedRegion?.name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Статус регіону</Label>
                        <Select onValueChange={(value) => setSelectedRegion(prev => prev ? {...prev, status: value} : null)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Оберіть статус" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="safe">Безпечно</SelectItem>
                            <SelectItem value="active">Активно</SelectItem>
                            <SelectItem value="alert">Тривога</SelectItem>
                            <SelectItem value="critical">Критично</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Рівень загрози</Label>
                        <Select onValueChange={(value) => setSelectedRegion(prev => prev ? {...prev, threatLevel: value} : null)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Оберіть рівень загрози" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Низька</SelectItem>
                            <SelectItem value="medium">Середня</SelectItem>
                            <SelectItem value="high">Висока</SelectItem>
                            <SelectItem value="critical">Критична</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <Button
                        onClick={() => handleUpdateRegion(selectedRegion?.status || "", selectedRegion?.threatLevel || "")}
                        disabled={updateRegionMutation.isPending}
                        className="w-full"
                        data-testid="button-save-region"
                      >
                        {updateRegionMutation.isPending ? "Збереження..." : "Зберегти"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}