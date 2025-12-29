import { useState } from 'react';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const initialMessages: Message[] = [
  {
    id: '1',
    role: 'assistant',
    content: 'Hello! I\'m your AI assistant for the Autonomous System Telemetry Agent. I can help you understand the agent\'s behavior, interpret metrics, and provide insights about the learning process. What would you like to know?',
    timestamp: new Date(Date.now() - 60000),
  },
];

const suggestedQuestions = [
  'What does the current loss value indicate?',
  'Explain the latent KLD metric',
  'Why is the fidelity score at 60%?',
  'How can I improve generalization?',
];

export function AIAssistantPanel() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const responses: Record<string, string> = {
        'loss': 'The current loss value of 0.0234 indicates the reconstruction error between input telemetry and the VAE\'s output. A value below 0.03 typically indicates good convergence. The model is learning to accurately reproduce the input patterns.',
        'kld': 'Latent KLD (Kullback-Leibler Divergence) measures how much the learned latent distribution deviates from the prior (typically standard normal). A value of 0.0089 is quite low, suggesting the latent space is well-regularized without mode collapse.',
        'fidelity': 'The 60.19% fidelity score quantifies how similar the synthetic data is to real telemetry. This is calculated using multiple metrics including correlation preservation, distribution similarity, and reconstruction accuracy. Scores above 50% indicate usable synthetic data.',
        'generalization': 'To improve generalization: 1) Train on a more diverse dataset combining FD001-FD004, 2) Use domain adaptation techniques, 3) Apply data augmentation, 4) Consider a larger latent dimension to capture more variation.',
      };

      let responseContent = 'I can help you understand the agent\'s metrics and behavior. Could you be more specific about what aspect you\'d like to explore?';
      
      const inputLower = input.toLowerCase();
      if (inputLower.includes('loss')) responseContent = responses['loss'];
      else if (inputLower.includes('kld') || inputLower.includes('divergence')) responseContent = responses['kld'];
      else if (inputLower.includes('fidelity') || inputLower.includes('60%')) responseContent = responses['fidelity'];
      else if (inputLower.includes('generalization') || inputLower.includes('improve')) responseContent = responses['generalization'];

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const handleSuggestionClick = (question: string) => {
    setInput(question);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="font-semibold text-foreground">AI Assistant</h2>
          <p className="text-xs text-muted-foreground">Powered by ASTA Intelligence</p>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex gap-3',
                message.role === 'user' ? 'flex-row-reverse' : ''
              )}
            >
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                message.role === 'user' ? 'bg-primary' : 'bg-muted'
              )}>
                {message.role === 'user' ? (
                  <User className="w-4 h-4 text-primary-foreground" />
                ) : (
                  <Bot className="w-4 h-4 text-muted-foreground" />
                )}
              </div>
              <div className={cn(
                'max-w-[80%] rounded-lg px-4 py-3',
                message.role === 'user' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted text-foreground'
              )}>
                <p className="text-sm">{message.content}</p>
                <p className={cn(
                  'text-[10px] mt-2',
                  message.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground'
                )}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                <Bot className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="bg-muted rounded-lg px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Suggestions */}
      <div className="px-4 py-2 border-t border-border">
        <p className="text-xs text-muted-foreground mb-2">Suggested questions:</p>
        <div className="flex flex-wrap gap-2">
          {suggestedQuestions.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSuggestionClick(q)}
              className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about the agent..."
            className="flex-1"
          />
          <Button onClick={handleSend} disabled={!input.trim() || isTyping}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
