import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bot } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function BotChatPreview() {
  // Mock conversation data - in a real app, this would come from the API
  const sampleConversation = [
    {
      id: "1",
      type: "bot",
      message: "Good morning! 🌅 Ready to start your day? Please share your top 3 tasks for today.",
      timestamp: "9:00 AM"
    },
    {
      id: "2", 
      type: "user",
      message: "1. Complete quarterly report\n2. Client meeting at 2 PM\n3. Code review for new feature",
      timestamp: "9:05 AM"
    },
    {
      id: "3",
      type: "bot", 
      message: "Perfect! I've recorded your tasks. I'll check in with you this evening to see how many hours you spent on each. Have a productive day! 🚀",
      timestamp: "9:06 AM"
    }
  ];

  return (
    <Card className="bg-surface shadow-sm border border-border" data-testid="bot-chat-preview">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Bot Conversation Preview</h2>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-success rounded-full"></span>
            <span className="text-sm text-muted-foreground">Bot Active</span>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="max-w-md mx-auto bg-accent/30 rounded-lg p-4">
          <div className="space-y-4">
            {sampleConversation.map((message) => (
              <div 
                key={message.id}
                className={`flex items-start space-x-2 ${
                  message.type === "user" ? "justify-end" : ""
                }`}
                data-testid={`chat-message-${message.id}`}
              >
                {message.type === "bot" && (
                  <div className="w-8 h-8 bg-success rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="text-white text-sm h-4 w-4" />
                  </div>
                )}
                
                <div 
                  className={`rounded-lg px-3 py-2 max-w-xs ${
                    message.type === "bot" 
                      ? "bg-surface border border-border" 
                      : "bg-primary text-primary-foreground"
                  }`}
                >
                  <p className="text-sm whitespace-pre-line">{message.message}</p>
                  <span 
                    className={`text-xs mt-1 block ${
                      message.type === "bot" ? "text-muted-foreground" : "text-primary-foreground/70"
                    }`}
                  >
                    {message.timestamp}
                  </span>
                </div>
                
                {message.type === "user" && (
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarFallback className="text-xs">SJ</AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
