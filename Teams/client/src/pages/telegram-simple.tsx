import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Users, MessageSquare } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";

interface TelegramStatus {
  telegram_configured: boolean;
  demo_mode: boolean;
  status: string;
  bot_username?: string;
}

interface Employee {
  id: string;
  name: string;
  phoneNumber: string;
  department: string;
  telegramChatId?: string;
  telegramUsername?: string;
}

interface BulkMessageResponse {
  success: boolean;
  message: string;
  successCount?: number;
  failureCount?: number;
  noTelegramCount?: number;
  needsSetup?: boolean;
}

export default function TelegramSimple() {
  const { data: status, isLoading: statusLoading } = useQuery<TelegramStatus>({
    queryKey: ['api', 'telegram', 'status'],
  });

  const { data: employees, isLoading: employeesLoading } = useQuery<Employee[]>({
    queryKey: ['api', 'employees'],
  });

  const sendMorningMutation = useMutation<BulkMessageResponse, Error, void>({
    mutationFn: async (): Promise<BulkMessageResponse> => {
      const response = await apiRequest("POST", "/api/telegram/send-bulk", { messageType: "morning" });
      return await response.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api', 'employees'] }),
  });

  const sendEveningMutation = useMutation<BulkMessageResponse, Error, void>({
    mutationFn: async (): Promise<BulkMessageResponse> => {
      const response = await apiRequest("POST", "/api/telegram/send-bulk", { messageType: "evening" });
      return await response.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api', 'employees'] }),
  });

  if (statusLoading || employeesLoading) {
    return (
      <div className="min-h-screen flex bg-app-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Loading Telegram Bot Dashboard...</h1>
          </div>
        </div>
      </div>
    );
  }

  const isConfigured = status?.telegram_configured || false;
  const employeeCount = employees?.length || 0;
  const connectedEmployees = employees?.filter(emp => emp.telegramChatId).length || 0;
  const needsSetupCount = employeeCount - connectedEmployees;

  return (
    <div className="min-h-screen flex bg-app-background" data-testid="telegram-page">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header
          title="Telegram Bot"
          description="Free WhatsApp-style time tracking for your team"
          showBackButton={true}
        />
        
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">

            {/* Status Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-6 text-center">
                  <CheckCircle className={`h-8 w-8 mx-auto mb-2 ${isConfigured ? 'text-green-500' : 'text-yellow-500'}`} />
                  <div className="font-semibold">{isConfigured ? 'Ready' : 'Demo Mode'}</div>
                  <div className="text-sm text-gray-600">Bot Status</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6 text-center">
                  <Users className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                  <div className="font-semibold">{connectedEmployees}/{employeeCount}</div>
                  <div className="text-sm text-gray-600">Connected to Telegram</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6 text-center">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 text-green-600" />
                  <div className="font-semibold">Unlimited</div>
                  <div className="text-sm text-gray-600">Free Messages</div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Send Daily Messages</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button
                    onClick={() => sendMorningMutation.mutate()}
                    disabled={sendMorningMutation.isPending}
                    className="w-full"
                    data-testid="button-send-morning"
                  >
                    {sendMorningMutation.isPending ? "Sending..." : "Send Morning Reminders"}
                  </Button>
                  
                  <Button
                    onClick={() => sendEveningMutation.mutate()}
                    disabled={sendEveningMutation.isPending}
                    variant="outline"
                    className="w-full"
                    data-testid="button-send-evening"
                  >
                    {sendEveningMutation.isPending ? "Sending..." : "Send Evening Check-ins"}
                  </Button>
                </div>

          {(sendMorningMutation.data || sendEveningMutation.data) && (
            <div className={`mt-4 p-4 border rounded-lg ${
              (sendMorningMutation.data?.success || sendEveningMutation.data?.success) 
                ? 'bg-green-50 border-green-200' 
                : 'bg-yellow-50 border-yellow-200'
            }`}>
              <div className="flex items-center gap-2">
                <CheckCircle className={`h-4 w-4 ${
                  (sendMorningMutation.data?.success || sendEveningMutation.data?.success) 
                    ? 'text-green-600' 
                    : 'text-yellow-600'
                }`} />
                <span className={`font-medium ${
                  (sendMorningMutation.data?.success || sendEveningMutation.data?.success) 
                    ? 'text-green-800' 
                    : 'text-yellow-800'
                }`}>
                  {(sendMorningMutation.data?.success || sendEveningMutation.data?.success) ? 'Success!' : 'Partial Success'}
                </span>
              </div>
              <p className={`text-sm mt-1 ${
                (sendMorningMutation.data?.success || sendEveningMutation.data?.success) 
                  ? 'text-green-700' 
                  : 'text-yellow-700'
              }`}>
                {sendMorningMutation.data?.message || sendEveningMutation.data?.message}
              </p>
              {(sendMorningMutation.data?.needsSetup || sendEveningMutation.data?.needsSetup) && (
                <p className="text-yellow-700 text-sm mt-2 font-medium">
                  ⚠️ Some employees need to connect to Telegram first. See setup instructions below.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Setup Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Employee Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {needsSetupCount > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                <h4 className="font-semibold text-yellow-800 mb-2">
                  ⚠️ {needsSetupCount} employee{needsSetupCount > 1 ? 's' : ''} need{needsSetupCount === 1 ? 's' : ''} to connect to Telegram
                </h4>
                <p className="text-yellow-700 text-sm mb-3">
                  <strong>Important:</strong> In Telegram, employees must message the bot first before you can send them messages. 
                  This is different from WhatsApp and is a security feature.
                </p>
                <div className="text-sm text-yellow-700">
                  <strong>Tell your employees to:</strong>
                  <ol className="list-decimal list-inside mt-2 space-y-1">
                    <li>Install Telegram app (completely free)</li>
                    <li>Search for your bot username</li>
                    <li>Click "Start" and send any message like "Hello"</li>
                    <li>Once they do this, you can send them daily reminders!</li>
                  </ol>
                </div>
              </div>
            )}

            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">📱 How it works:</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Employee installs Telegram (free app)</li>
                <li>Employee messages your bot first (just once)</li>
                <li>You can then send them daily reminders automatically</li>
                <li>They reply naturally: "worked 8 hours today on client project"</li>
                <li>AI automatically extracts tasks and time data</li>
              </ol>
            </div>

            {employeeCount > 0 && (
              <div className="bg-white border p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Employee Connection Status:</h4>
                <div className="space-y-2">
                  {employees?.map((employee) => (
                    <div key={employee.id} className="flex items-center justify-between text-sm">
                      <div>
                        <span className="font-medium">{employee.name}</span>
                        {employee.telegramChatId && (
                          <div className="text-xs text-gray-500">Chat ID: {employee.telegramChatId}</div>
                        )}
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          employee.telegramChatId 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {employee.telegramChatId ? '✅ Connected' : '⏳ Needs Setup'}
                        </span>
                        {!employee.telegramChatId && (
                          <div className="text-xs text-gray-500 mt-1">
                            Tell {employee.name.split(' ')[0]} to message the bot
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Fix for Testing */}
      {needsSetupCount > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-800">🔧 Quick Setup Help</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="text-blue-700 text-sm">
                <strong>Right now:</strong> Your employee has messaged the bot, but they're not connected yet.
              </p>
              <div className="bg-white p-3 rounded border text-sm">
                <strong>What's happening:</strong>
                <ol className="list-decimal list-inside mt-2 space-y-1 text-gray-700">
                  <li>Rohith has found your bot and sent messages ✅</li>
                  <li>The bot received the messages ✅</li>
                  <li>But it can't identify which employee it is ❌</li>
                </ol>
              </div>
              <div className="bg-green-100 p-3 rounded border text-sm">
                <strong>✅ Solution:</strong> The bot will automatically recognize employees by their first name. 
                Ask Rohith to send his full name: <strong>"I am Rohith K"</strong> and the bot will connect him!
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Features */}
      <Card>
        <CardHeader>
          <CardTitle>Why Telegram Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-green-600 mb-2">Free Forever</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• Unlimited messages</li>
                <li>• No monthly costs</li>
                <li>• Works for any team size</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-blue-600 mb-2">Easy for Employees</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• WhatsApp-like interface</li>
                <li>• Natural language input</li>
                <li>• Works on all devices</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Daily Example */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Workflow Example</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-yellow-50 p-3 rounded-lg">
              <div className="font-semibold text-yellow-800">9 AM - Morning Planning</div>
              <div className="text-sm text-yellow-700">Bot: "Good morning! What are your tasks today?"</div>
              <div className="text-sm text-yellow-600">Employee: "client project 6 hours, meetings 2 hours"</div>
            </div>
            
            <div className="bg-green-50 p-3 rounded-lg">
              <div className="font-semibold text-green-800">6 PM - Evening Check-in</div>
              <div className="text-sm text-green-700">Bot: "How did your day go?"</div>
              <div className="text-sm text-green-600">Employee: "finished project, 7 hours total"</div>
            </div>
          </div>
        </CardContent>
      </Card>
          </div>
        </main>
      </div>
    </div>
  );
}