import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageSquare, ArrowLeft, Plus, Trash2, ExternalLink, Clock, Hash } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type TelegramChannel } from "@shared/schema";

export default function TelegramChannelsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newChannel, setNewChannel] = useState({
    url: "",
    name: ""
  });

  const { data: channels, isLoading: channelsLoading } = useQuery<TelegramChannel[]>({
    queryKey: ['/api/v1/channels'],
  });

  const createChannelMutation = useMutation({
    mutationFn: async (data: { url: string; name: string }) => {
      const response = await apiRequest('POST', '/api/v1/channels', data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/channels'] });
      toast({
        title: "Успіх",
        description: "Telegram канал додано успішно",
      });
      setIsCreateDialogOpen(false);
      setNewChannel({ url: "", name: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Помилка",
        description: error.message || "Не вдалося додати канал",
        variant: "destructive",
      });
    },
  });

  const removeChannelMutation = useMutation({
    mutationFn: async (channelId: string) => {
      await apiRequest('DELETE', `/api/v1/channels/${channelId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/channels'] });
      toast({
        title: "Успіх",
        description: "Telegram канал видалено",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Помилка",
        description: error.message || "Не вдалося видалити канал",
        variant: "destructive",
      });
    },
  });

  const handleCreateChannel = () => {
    if (!newChannel.url || !newChannel.name) {
      toast({
        title: "Помилка",
        description: "Заповніть всі поля",
        variant: "destructive",
      });
      return;
    }

    if (!newChannel.url.includes('t.me/')) {
      toast({
        title: "Помилка",
        description: "Введіть правильний Telegram URL (повинен містити t.me/)",
        variant: "destructive",
      });
      return;
    }

    createChannelMutation.mutate({
      url: newChannel.url,
      name: newChannel.name,
    });
  };

  const handleRemoveChannel = (channelId: string) => {
    if (confirm('Ви впевнені, що хочете видалити цей канал?')) {
      removeChannelMutation.mutate(channelId);
    }
  };

  if (channelsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <MessageSquare className="animate-pulse mx-auto mb-4" size={48} />
          <p>Завантаження Telegram каналів...</p>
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
                <MessageSquare className="text-blue-500 mr-3" size={24} />
                <h1 className="text-xl font-bold text-gray-900">Telegram Канали</h1>
              </div>
            </div>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-channel">
                  <Plus size={16} className="mr-2" />
                  Додати Канал
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Додати новий Telegram канал</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Назва каналу</Label>
                    <Input
                      value={newChannel.name}
                      onChange={(e) => setNewChannel({...newChannel, name: e.target.value})}
                      placeholder="Введіть назву каналу..."
                      data-testid="input-channel-name"
                    />
                  </div>
                  
                  <div>
                    <Label>URL каналу</Label>
                    <Input
                      value={newChannel.url}
                      onChange={(e) => setNewChannel({...newChannel, url: e.target.value})}
                      placeholder="https://t.me/channel_name"
                      data-testid="input-channel-url"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Приклад: https://t.me/ukraina24tv
                    </p>
                  </div>
                  
                  <Button
                    onClick={handleCreateChannel}
                    disabled={createChannelMutation.isPending}
                    className="w-full"
                    data-testid="button-submit-channel"
                  >
                    {createChannelMutation.isPending ? "Додавання..." : "Додати Канал"}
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
              <CardTitle className="text-sm font-medium">Всього Каналів</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{channels?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Активні</CardTitle>
              <MessageSquare className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {channels?.filter(c => c.isActive).length || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Всього Повідомлень</CardTitle>
              <Hash className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {channels?.reduce((sum, c) => sum + c.messageCount, 0) || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Останній Синх</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm">
                {channels?.length ? 
                  new Date(Math.max(...channels.map(c => new Date(c.lastSync).getTime()))).toLocaleDateString('uk-UA')
                  : 'Немає'
                }
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Channels Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {channels?.map((channel) => (
            <Card key={channel.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <MessageSquare size={20} className="text-blue-500" />
                      {channel.name}
                    </CardTitle>
                    <Badge variant={channel.isActive ? "default" : "secondary"}>
                      {channel.isActive ? "Активний" : "Неактивний"}
                    </Badge>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(channel.url, '_blank')}
                      data-testid={`button-open-${channel.id}`}
                    >
                      <ExternalLink size={14} />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveChannel(channel.id)}
                      disabled={removeChannelMutation.isPending}
                      data-testid={`button-remove-${channel.id}`}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">URL:</p>
                  <p className="text-sm font-mono bg-gray-50 p-2 rounded truncate">
                    {channel.url}
                  </p>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Повідомлення:</span>
                  <div className="flex items-center">
                    <Hash size={14} className="mr-1 text-blue-500" />
                    <span className="font-medium">{channel.messageCount.toLocaleString()}</span>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Останній синх:</span>
                  <div className="flex items-center">
                    <Clock size={14} className="mr-1 text-gray-400" />
                    <span className="text-sm">
                      {new Date(channel.lastSync).toLocaleTimeString('uk-UA')}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {(!channels || channels.length === 0) && (
            <div className="col-span-full">
              <Card>
                <CardContent className="text-center py-12">
                  <MessageSquare className="mx-auto mb-4 text-gray-400" size={64} />
                  <h3 className="text-lg font-medium mb-2">Немає каналів</h3>
                  <p className="text-muted-foreground mb-4">
                    Додайте перший Telegram канал для моніторингу
                  </p>
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus size={16} className="mr-2" />
                    Додати Канал
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}