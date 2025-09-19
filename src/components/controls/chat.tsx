import { useEffect, useRef, useState } from 'react';

import { useChat } from 'ai/react';

import { useAtom } from 'jotai';
import { ArrowUp, BotMessageSquareIcon, Mic, Paperclip, PauseIcon, SpeechIcon } from 'lucide-react';

import {
  chatModeAtom,
  chatMessagesAtom,
  debugAtom,
  inputTextAtom,
  isRecordingAtom,
  mediaStreamActiveAtom,
  providerModelAtom,
  sessionDataAtom,
  voiceIdAtom,
  isAvatarSpeakingAtom,
} from '@/lib/atoms';

import { useAzureSpeech } from '@/hooks/useAzureSpeech';
import { useAzureAvatar } from '@/hooks/useAzureAvatar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Textarea } from '../ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { INITIAL_PROMPT } from '@/lib/constants';

export function Chat() {
  const [voiceId] = useAtom(voiceIdAtom);
  const { isRecording, recognizedText, startRecognition, stopRecognition, speakText, clearRecognizedText } =
    useAzureSpeech(voiceId);
  const { avatarSession, speakText: avatarSpeakText } = useAzureAvatar();
  const [sessionData] = useAtom(sessionDataAtom);
  const [mediaStreamActive] = useAtom(mediaStreamActiveAtom);
  const [, setDebug] = useAtom(debugAtom);
  // Always in chat mode, remove toggle
  const [_, setChatMode] = useAtom(chatModeAtom);
  const chatMode = true;
  const [providerModel, setProviderModel] = useAtom(providerModelAtom);
  const [, setChatMessages] = useAtom(chatMessagesAtom);
  const [, setIsRecordingAtom] = useAtom(isRecordingAtom);
  const [isAvatarSpeaking] = useAtom(isAvatarSpeakingAtom);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [lastSpokenMessageId, setLastSpokenMessageId] = useState<string>('');
  const [isCurrentlySpeaking, setIsCurrentlySpeaking] = useState(false);
  const [pendingSendTimeout, setPendingSendTimeout] = useState<NodeJS.Timeout | null>(null);

  // Track manual user actions to prevent auto-restart overrides
  const [userManuallyStopped, setUserManuallyStopped] = useState(false);
  const [isProcessingResponse, setIsProcessingResponse] = useState(false);

  // Track if we've already auto-started recording for this avatar session
  const [hasAutoStartedForSession, setHasAutoStartedForSession] = useState(false);

  // Use refs to avoid stale closure issues
  const isRecordingRef = useRef(isRecording);
  const chatModeRef = useRef(chatMode);
  const isCurrentlySpeakingRef = useRef(isCurrentlySpeaking);
  const isAvatarSpeakingRef = useRef(isAvatarSpeaking);

  // Update refs when state changes
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    chatModeRef.current = chatMode;
  }, [chatMode]);

  useEffect(() => {
    isCurrentlySpeakingRef.current = isCurrentlySpeaking;
  }, [isCurrentlySpeaking]);

  useEffect(() => {
    isAvatarSpeakingRef.current = isAvatarSpeaking;
  }, [isAvatarSpeaking]);

  // Generate a consistent session ID for this chat session
  const [sessionId] = useState(() => `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`);

  // Auto-start recording when avatar connects (for seamless conversation)
  useEffect(() => {
    const shouldAutoStart =
      avatarSession?.status === 'connected' &&
      chatMode &&
      !isRecording &&
      !isCurrentlySpeaking &&
      !isAvatarSpeaking &&
      !hasAutoStartedForSession;

    if (shouldAutoStart) {
      setHasAutoStartedForSession(true);
      // Small delay to ensure avatar is fully ready
      setTimeout(() => {
        if (!isRecording && !isCurrentlySpeaking && !isAvatarSpeaking) {
          startRecognition();
        }
      }, 2000);
    }
  }, [
    avatarSession?.status,
    chatMode,
    isRecording,
    isCurrentlySpeaking,
    isAvatarSpeaking,
    hasAutoStartedForSession,
    startRecognition,
  ]);

  // Reset auto-start flag when avatar disconnects
  useEffect(() => {
    setIsRecordingAtom(isRecording);
  }, [isRecording, setIsRecordingAtom]);

  const { input, setInput, handleSubmit, handleInputChange, messages, isLoading, error, stop, append } =
    useChat({
      api: '/api/chat',
      body: {
        provider: providerModel,
        temperature: 0.7,
        maxTokens: 4096,
        sessionId,
      },
      onResponse: (response) => {
        console.log('AI Response:', response);
      },
      onFinish: async (message) => {
        console.log('🤖 AI Response finished:', message);
        setIsLoadingChat(false);

        // Speak the complete assistant response when streaming is finished
        if (
          message &&
          message.role === 'assistant' &&
          message.content &&
          !isCurrentlySpeaking &&
          !isProcessingResponse
        ) {
          console.log('🔊 About to speak AI response:', message.content.substring(0, 50) + '...');
          setIsCurrentlySpeaking(true);
          setIsProcessingResponse(true);
          setLastSpokenMessageId(message.id);

          // If avatar is connected, use avatar speakText, otherwise use regular TTS
          if (avatarSession?.status === 'connected') {
            console.log(`Speaking assistant response with avatar voice: ${voiceId}`);
            avatarSpeakText(message.content, voiceId)
              .then(() => {
                console.log('Avatar speech request completed');
                setIsCurrentlySpeaking(false);
                setIsProcessingResponse(false);
                // Note: Auto-restart will be handled by useEffect watching isAvatarSpeaking
              })
              .catch((error) => {
                console.log(`Avatar speak error: ${error.message}`);
                // Fallback to regular TTS if avatar fails
                speakText(message.content)
                  .then(() => {
                    setIsCurrentlySpeaking(false);
                    setIsProcessingResponse(false);
                    // Auto-restart recording if user hasn't manually stopped
                    if (chatMode && !userManuallyStopped) {
                      setTimeout(() => {
                        startRecognition();
                      }, 500);
                    }
                  })
                  .catch((ttsError) => {
                    setIsCurrentlySpeaking(false);
                    setIsProcessingResponse(false);
                    // Auto-restart recording even after error if user hasn't manually stopped
                    if (chatMode && !userManuallyStopped) {
                      setTimeout(() => {
                        startRecognition();
                      }, 500);
                    }
                  });
              });
          } else {
            console.log(`Speaking assistant response with regular TTS voice: ${voiceId}`);
            speakText(message.content)
              .then(() => {
                setIsCurrentlySpeaking(false);
                setIsProcessingResponse(false);
                // Auto-restart recording if user hasn't manually stopped
                if (chatMode && !userManuallyStopped) {
                  setTimeout(() => {
                    startRecognition();
                  }, 500);
                }
              })
              .catch((error) => {
                console.log(`Regular TTS error: ${error.message}`);
                setIsCurrentlySpeaking(false);
                setIsProcessingResponse(false);
                // Auto-restart recording even after error if user hasn't manually stopped
                if (chatMode && !userManuallyStopped) {
                  setTimeout(() => {
                    startRecognition();
                  }, 500);
                }
              });
          }
        } else if (message && message.role === 'assistant') {
          // If assistant message has no content, reset processing state
          console.log('AI Response has no content, resetting processing state');
          setIsProcessingResponse(false);
          // Auto-restart recording if user hasn't manually stopped
          if (chatMode && !userManuallyStopped) {
            setTimeout(() => {
              startRecognition();
            }, 500);
          }
        }
      },
      onError: (error) => {
        console.error('Chat error:', error);
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
        setIsLoadingChat(false);
        setIsProcessingResponse(false); // Reset processing state on error
        // Add your error handling UI here
      },
      initialMessages: [
        {
          id: '1',
          role: 'system',
          content: INITIAL_PROMPT,
        },
      ],
    });

  // Sync messages from useChat with chatMessagesAtom
  useEffect(() => {
    // Exclude system prompt; streaming assistant message keeps same id in `messages`
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');
    setChatMessages((prev) => {
      const welcomeMessage = prev.find((m) => m.id === 'welcome-message');
      // Start from previous messages without welcome to rebuild deterministically
      const prevWithoutWelcome = prev.filter((m) => m.id !== 'welcome-message');

      // We'll update or append based on id (NOT content) to avoid duplicates when content grows during streaming
      const updated: typeof prevWithoutWelcome = [...prevWithoutWelcome];

      nonSystemMessages.forEach((msg) => {
        const existingIndex = updated.findIndex((m) => m.id === msg.id);
        if (existingIndex !== -1) {
          // Update content (streaming partial) in place
          updated[existingIndex] = { ...updated[existingIndex], content: msg.content, role: msg.role };
        } else {
          updated.push(msg);
        }
      });

      // Optionally remove any exact duplicate ids beyond first (cleanup just in case)
      const seen = new Set<string>();
      const deduped = updated.filter((m) => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });

      return welcomeMessage ? [welcomeMessage, ...deduped] : deduped;
    });
  }, [messages, setChatMessages]);

  // When recognizedText changes, send it to the agent/chat endpoint
  useEffect(() => {
    if (recognizedText && recognizedText.trim()) {
      console.log(`Processing recognized text: "${recognizedText}" (Chat mode: ${chatMode})`);

      // Clear any existing timeout to prevent multiple sends
      if (pendingSendTimeout) {
        clearTimeout(pendingSendTimeout);
        setPendingSendTimeout(null);
      }

      // Set the input field to show the current text
      setInput(recognizedText);

      // Wait for 2 seconds of silence before sending (debounce mechanism)
      const timeout = setTimeout(() => {
        if (chatMode && !isLoading && !isCurrentlySpeaking && !isProcessingResponse) {
          // Stop recording before sending message to avoid capturing assistant response
          if (isRecording) {
            stopRecognition();
          }

          setIsLoadingChat(true);
          setIsProcessingResponse(true);

          // Use append to directly add the user message
          append({
            role: 'user',
            content: recognizedText,
          });

          // Clear the input after sending
          setInput('');

          // Clear the recognized text AFTER we've used it
          clearRecognizedText();
          // Auto-restart will happen after assistant response is spoken (handled in onFinish callback)
        } else if (!chatMode) {
          // Repeat mode: just speak the input
          console.log(`Repeat mode: Speaking "${recognizedText}"`);
          if (avatarSession?.status === 'connected') {
            avatarSpeakText(recognizedText, voiceId)
              .then(() => {
                // Auto-restart recording after repeat mode speaking completes
                setTimeout(() => {
                  if (!isRecording && !isAvatarSpeaking) {
                    startRecognition();
                  }
                }, 1000);
              })
              .catch(() => {
                // Fallback to regular TTS and restart
                speakText(recognizedText)
                  .then(() => {
                    setTimeout(() => {
                      if (!isRecording && !isCurrentlySpeaking && !isAvatarSpeaking) {
                        startRecognition();
                      }
                    }, 1000);
                  })
                  .catch(() => {
                    // Even TTS failed, still restart
                    setTimeout(() => {
                      if (!isRecording && !isCurrentlySpeaking && !isAvatarSpeaking) {
                        startRecognition();
                      }
                    }, 1500);
                  });
              });
          } else {
            speakText(recognizedText)
              .then(() => {
                // Auto-restart recording after regular TTS in repeat mode
                setTimeout(() => {
                  if (!isRecording && !isCurrentlySpeaking && !isAvatarSpeaking) {
                    startRecognition();
                  }
                }, 1000);
              })
              .catch(() => {
                // Auto-restart even on TTS error
                setTimeout(() => {
                  if (!isRecording && !isCurrentlySpeaking && !isAvatarSpeaking) {
                    startRecognition();
                  }
                }, 1500);
              });
          }
          // Clear input after speaking
          setInput('');
          clearRecognizedText();
        }

        // Clear the timeout reference
        setPendingSendTimeout(null);
      }, 2000); // Wait 2 seconds after last speech recognition before sending

      // Store the timeout reference
      setPendingSendTimeout(timeout);

      // Store the timeout reference
      setPendingSendTimeout(timeout);
    }
  }, [recognizedText, chatMode]);

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (pendingSendTimeout) {
        clearTimeout(pendingSendTimeout);
      }
    };
  }, [pendingSendTimeout]);

  // TODO: Add logic to stream assistant messages to Azure Speech TTS

  async function handleInterrupt() {
    // Clear any pending send timeout
    if (pendingSendTimeout) {
      clearTimeout(pendingSendTimeout);
      setPendingSendTimeout(null);
    }

    // Mark as manually stopped to prevent auto-restart and reset processing state
    setUserManuallyStopped(true);
    setIsProcessingResponse(false);

    stopRecognition();
    stop();
    setDebug('Speech recognition interrupted manually');
  }

  // Wrapper functions to track manual user actions
  const handleManualStartRecording = () => {
    setUserManuallyStopped(false); // Reset manual stop flag when user manually starts
    startRecognition();
  };

  const handleManualStopRecording = () => {
    setUserManuallyStopped(true); // Set manual stop flag when user manually stops
    stopRecognition();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setDebug(`Submitting message: ${input}`);

    if (chatMode) {
      // Chat mode: send to AI and get response
      setIsLoadingChat(true);
      await handleSubmit(e);
    } else {
      // Repeat mode: just speak the input text
      setDebug(`Repeat mode: Speaking "${input}"`);
      if (avatarSession?.status === 'connected') {
        avatarSpeakText(input, voiceId)
          .then(() => {
            console.log('Manual repeat with avatar completed');
          })
          .catch((error) => {
            console.log(`Manual repeat avatar error: ${error.message}`);
            // Fallback to regular TTS
            speakText(input);
          });
      } else {
        speakText(input)
          .then(() => {
            console.log('Manual repeat with TTS completed');
          })
          .catch((error) => {
            console.log(`Manual repeat TTS error: ${error.message}`);
          });
      }
      // Clear input after speaking
      setInput('');
    }
  };

  return (
    <form onSubmit={handleFormSubmit}>
      {/* Chat mode is always enabled. Toggle removed. */}

      <div className="flex w-full items-center">
        <div className="bg-default flex w-full flex-col gap-1.5 rounded-[26px] border bg-background p-1.5 transition-colors">
          <div className="flex items-center gap-1.5 md:gap-2">
            <div className="flex flex-col">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" variant="ghost" size="icon" className="rounded-full">
                    <Paperclip className="size-5" />
                    <Input multiple={false} type="file" className="hidden" />
                    <span className="sr-only">Attach file</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Attach File</TooltipContent>
              </Tooltip>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <Textarea
                id="prompt-textarea"
                data-id="root"
                name="prompt"
                value={input}
                onChange={handleInputChange}
                dir="auto"
                rows={1}
                className="h-[40px] min-h-[40px] resize-none overflow-y-hidden rounded-none border-0 px-0 shadow-none focus:ring-0 focus-visible:ring-0"
              />
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant={isRecording ? 'default' : 'ghost'}
                  size="icon"
                  className={`rounded-full transition-all duration-200 ${
                    isRecording
                      ? 'bg-green-600 hover:bg-green-700 text-white ring-2 ring-green-400 ring-opacity-50 shadow-lg'
                      : chatMode && avatarSession?.status === 'connected'
                        ? 'bg-blue-50 hover:bg-blue-100 text-blue-600 border-2 border-blue-200'
                        : 'hover:bg-gray-100'
                  }`}
                  onClick={isRecording ? handleManualStopRecording : handleManualStartRecording}
                  aria-pressed={isRecording}
                >
                  <Mic className={`size-5 ${isRecording ? 'animate-pulse' : ''}`} />
                  <span className="sr-only">
                    {isRecording
                      ? 'Stop Recording'
                      : chatMode && avatarSession?.status === 'connected'
                        ? 'Auto-listening (click to stop)'
                        : 'Use Microphone'}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                {isRecording
                  ? 'Stop Recording'
                  : chatMode && avatarSession?.status === 'connected'
                    ? 'Auto-listening mode - speak naturally'
                    : 'Use Microphone'}
              </TooltipContent>
            </Tooltip>

            <Button
              // disabled={!isLoading}
              size="icon"
              type="button"
              className="rounded-full"
              onClick={handleInterrupt}
            >
              <PauseIcon className="size-5" />
            </Button>

            {/* ArrowUp button is not needed for voice-only, but can be kept for manual send if desired */}
            <Button size="icon" type="submit" className="rounded-full" disabled={!input.trim() || isLoading}>
              <ArrowUp className="size-5" />
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
