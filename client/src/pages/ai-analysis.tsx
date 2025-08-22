import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bot, Brain, ArrowLeft, Plus, Sparkles, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type AIAnalysis, type RegionData } from "@shared/schema";

export default function AIAnalysisPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newAnalysis, setNewAnalysis] = useState({
    type: "",
    content: "",
    regionId: ""
  });

  const { data: analyses, isLoading: analysesLoading } = useQuery<AIAnalysis[]>({
    queryKey: ['/api/v1/analyses'],
  });

  const { data: regions } = useQuery<RegionData[]>({
    queryKey: ['/api/v1/regions'],
  });

  const createAnalysisMutation = useMutation({
    mutationFn: async (data: { type: string; content: string; regionId?: string }) => {
      const response = await apiRequest('POST', '/api/v1/analyses', data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/analyses'] });
      toast({
        title: "Успіх",
        description: "AI аналіз створено успішно",
      });
      setIsCreateDialogOpen(false);
      setNewAnalysis({ type: "", content: "", regionId: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Помилка",
        description: error.message || "Не вдалося створити аналіз",
        variant: "destructive",
      });
    },
  });

  const getAnalysisTypeColor = (type: string) => {
    switch (type) {
      case "threat_assessment": return "destructive";
      case "pattern_analysis": return "default";
      case "risk_evaluation": return "secondary";
      case "general": return "outline";
      default: return "outline";
    }
  };

  const getAnalysisTypeName = (type: string) => {
    switch (type) {
      case "threat_assessment": return "Оцінка загроз";
      case "pattern_analysis": return "Аналіз патернів";
      case "risk_evaluation": return "Оцінка ризиків";
      case "general": return "Загальний аналіз";
      default: return type;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return "text-green-600";
    if (confidence >= 0.7) return "text-yellow-600";
    return "text-red-600";
  };

  const handleCreateAnalysis = () => {
    if (!newAnalysis.type || !newAnalysis.content) {
      toast({
        title: "Помилка",
        description: "Заповніть всі обов'язкові поля",
        variant: "destructive",
      });
      return;
    }

    createAnalysisMutation.mutate({
      type: newAnalysis.type,
      content: newAnalysis.content,
      regionId: newAnalysis.regionId || undefined,
    });
  };

  if (analysesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Bot className="animate-pulse mx-auto mb-4" size={48} />
          <p>Завантаження AI аналізів...</p>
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
                <Bot className="text-purple-600 mr-3" size={24} />
                <h1 className="text-xl font-bold text-gray-900">AI Аналіз Загроз</h1>
              </div>
            </div>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-analysis">
                  <Plus size={16} className="mr-2" />
                  Новий Аналіз
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Створити новий AI аналіз</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Тип аналізу</Label>
                    <Select value={newAnalysis.type} onValueChange={(value) => setNewAnalysis({...newAnalysis, type: value})}>
                      <SelectTrigger data-testid="select-analysis-type">
                        <SelectValue placeholder="Оберіть тип аналізу" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="threat_assessment">Оцінка загроз</SelectItem>
                        <SelectItem value="pattern_analysis">Аналіз патернів</SelectItem>
                        <SelectItem value="risk_evaluation">Оцінка ризиків</SelectItem>
                        <SelectItem value="general">Загальний аналіз</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Регіон (опціонально)</Label>
                    <Select value={newAnalysis.regionId} onValueChange={(value) => setNewAnalysis({...newAnalysis, regionId: value})}>
                      <SelectTrigger data-testid="select-region">
                        <SelectValue placeholder="Оберіть регіон" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Всі регіони</SelectItem>
                        {regions?.map((region) => (
                          <SelectItem key={region.id} value={region.id}>{region.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Контент для аналізу</Label>
                    <Textarea
                      value={newAnalysis.content}
                      onChange={(e) => setNewAnalysis({...newAnalysis, content: e.target.value})}
                      placeholder="Введіть дані для аналізу..."
                      rows={4}
                      data-testid="textarea-analysis-content"
                    />
                  </div>
                  
                  <Button
                    onClick={handleCreateAnalysis}
                    disabled={createAnalysisMutation.isPending}
                    className="w-full"
                    data-testid="button-submit-analysis"
                  >
                    {createAnalysisMutation.isPending ? "Обробка..." : "Створити Аналіз"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Всього Аналізів</CardTitle>
              <Brain className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analyses?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Середня Точність</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analyses?.length ? 
                  `${((analyses.reduce((sum, a) => sum + a.confidence, 0) / analyses.length) * 100).toFixed(0)}%`
                  : '0%'
                }
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Високоточні</CardTitle>
              <Sparkles className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {analyses?.filter(a => a.confidence >= 0.9).length || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Останній Аналіз</CardTitle>
              <Bot className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm">
                {analyses?.length ? 
                  new Date(analyses[0].createdAt).toLocaleDateString('uk-UA')
                  : 'Немає'
                }
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analyses List */}
        <div className="space-y-6">
          {analyses?.map((analysis) => (
            <Card key={analysis.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <Badge variant={getAnalysisTypeColor(analysis.type)}>
                        {getAnalysisTypeName(analysis.type)}
                      </Badge>
                      {analysis.regionId && (
                        <Badge variant="outline">
                          {regions?.find(r => r.id === analysis.regionId)?.name || 'Невідомий регіон'}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg">
                      Аналіз від {new Date(analysis.createdAt).toLocaleDateString('uk-UA')}
                    </CardTitle>
                  </div>
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${getConfidenceColor(analysis.confidence)}`}>
                      {(analysis.confidence * 100).toFixed(0)}%
                    </div>
                    <div className="text-sm text-muted-foreground">точність</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">Вхідні дані:</h4>
                  <p className="text-sm bg-gray-50 p-3 rounded-lg">{analysis.content}</p>
                </div>
                
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">Результат аналізу:</h4>
                  <p className="text-sm bg-blue-50 p-3 rounded-lg border-l-4 border-blue-500">
                    {analysis.result}
                  </p>
                </div>
                
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <span>ID: {analysis.id}</span>
                  <span>{new Date(analysis.createdAt).toLocaleString('uk-UA')}</span>
                </div>
              </CardContent>
            </Card>
          ))}

          {(!analyses || analyses.length === 0) && (
            <Card>
              <CardContent className="text-center py-12">
                <Bot className="mx-auto mb-4 text-gray-400" size={64} />
                <h3 className="text-lg font-medium mb-2">Немає аналізів</h3>
                <p className="text-muted-foreground mb-4">
                  Створіть перший AI аналіз для початку роботи
                </p>
                <Button onClick={() => setIsCreateDialogOpen(true)}>
                  <Plus size={16} className="mr-2" />
                  Створити Аналіз
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}