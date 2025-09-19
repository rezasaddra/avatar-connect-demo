import { useAtom } from 'jotai';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { BotIcon, UserIcon, MessageCircleIcon, MicIcon } from 'lucide-react';
import { chatMessagesAtom, isRecordingAtom } from '@/lib/atoms';
import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { WELCOME_MESSAGE } from '@/lib/constants';

export function ChatMessages() {
  const [messages, setMessages] = useAtom(chatMessagesAtom);
  const [isRecording] = useAtom(isRecordingAtom);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Add welcome message on first load only
  useEffect(() => {
    if (messages.length === 0) {
      console.log('💬 Adding welcome message');
      setMessages([
        {
          id: 'welcome-message',
          role: 'assistant',
          content: WELCOME_MESSAGE,
        },
      ]);
    }
  }, []); // Empty dependency array - run only once on mount

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Debug messages changes
  useEffect(() => {
    console.log(
      '💬 Messages updated:',
      messages.length,
      messages.map((m) => ({ role: m.role, content: m.content.substring(0, 30) + '...' })),
    );
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="relative flex h-full flex-col rounded-xl border bg-background/50 p-4">
        <div className="flex items-center gap-2 mb-4">
          <MessageCircleIcon className="h-5 w-5 text-muted-foreground" />
          <h3 className="font-semibold text-sm">Chat Messages</h3>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-muted-foreground text-center">
            No messages yet.
            <br />
            Start a conversation to see messages here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full max-h-full flex-col rounded-xl border bg-background/50 p-4 overflow-hidden">
      <div className="flex items-center gap-2 mb-4 flex-shrink-0">
        <MessageCircleIcon className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold text-sm">Conversation</h3>
        <Badge variant="secondary" className="text-xs">
          {messages.filter((m) => m.role !== 'system').length}
        </Badge>
        {isRecording && (
          <Badge variant="default" className="text-xs flex items-center gap-1 bg-green-600">
            <MicIcon className="h-3 w-3" />
            Listening
          </Badge>
        )}
      </div>

      <div className="flex-1 overflow-y-auto scroll-smooth min-h-0" ref={scrollContainerRef}>
        <div className="space-y-3 pr-1">
          {messages
            .filter((message) => message.role !== 'system')
            .filter(
              (message) => message.role !== 'assistant' || (message.content && message.content.trim() !== ''),
            )
            .map((message, index) => (
              <div
                key={message.id || `message-${index}-${message.content.substring(0, 20)}`}
                className={cn(
                  'flex gap-3 p-3 rounded-lg text-sm',
                  message.role === 'user'
                    ? 'bg-red-50 border border-red-200 dark:bg-red-950/20 dark:border-red-900/30'
                    : 'bg-blue-50 border border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/30',
                )}
              >
                <div
                  className={cn(
                    'flex-shrink-0 rounded-full p-1.5',
                    message.role === 'user' ? 'bg-red-500 text-white' : 'bg-blue-500 text-white',
                  )}
                >
                  {message.role === 'user' ? (
                    <UserIcon className="h-3 w-3" />
                  ) : (
                    <BotIcon className="h-3 w-3" />
                  )}
                </div>
                <div className="flex-1 min-w-0 overflow-hidden">
                  <div
                    className={cn(
                      'font-medium text-xs mb-1',
                      message.role === 'user'
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-blue-700 dark:text-blue-300',
                    )}
                  >
                    {message.role === 'user' ? 'You' : 'Assistant'}
                  </div>
                  <div
                    className={cn(
                      'text-sm leading-relaxed break-words overflow-auto',
                      message.role === 'user'
                        ? 'text-red-900 dark:text-red-100'
                        : 'text-blue-900 dark:text-blue-100',
                    )}
                    style={{ maxHeight: '250px' }}
                  >
                    {message.role === 'assistant' ? (
                      <ReactMarkdown
                        components={{
                          ul: ({ node, ...props }) => <ul className="list-disc ml-5" {...props} />,
                          ol: ({ node, ...props }) => <ol className="list-decimal ml-5" {...props} />,
                          li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                          p: ({ node, ...props }) => <p className="mb-2" {...props} />,
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    ) : (
                      message.content
                    )}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
