import React from 'react';
import { useAtom } from 'jotai';
import { mediaStreamActiveAtom } from '@/lib/atoms';
import { Badge } from '../ui/badge';
import MediaPlayer from '../media-player';
import { Chat } from '../controls/chat';
import { ChatMessages } from '../controls/chat-messages';

export function Demo() {
  const [mediaStreamActive] = useAtom(mediaStreamActiveAtom);

  return (
    <div className="h-full w-full flex gap-4 p-4 overflow-hidden">
      {/* Left Section: Avatar + Textbox */}
      <div className="flex-1 flex flex-col min-h-0 max-h-full">
        <div className="relative flex-1 min-h-0 overflow-hidden">
          {/* Badge positioned over avatar */}
          <Badge variant="outline" className="absolute right-2 top-2 font-mono font-normal z-20 bg-background/90 backdrop-blur-sm shadow-lg">
            {mediaStreamActive ? (
              <div className="flex space-x-1">
                <svg
                  className="text-green-500"
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="currentColor"
                    d="M6.343 4.938a1 1 0 0 1 0 1.415a8.003 8.003 0 0 0 0 11.317a1 1 0 1 1-1.414 1.414c-3.907-3.906-3.907-10.24 0-14.146a1 1 0 0 1 1.414 0m12.732 0c3.906 3.907 3.906 10.24 0 14.146a1 1 0 0 1-1.415-1.414a8.003 8.003 0 0 0 0-11.317a1 1 0 0 1 1.415-1.415M9.31 7.812a1 1 0 0 1 0 1.414a3.92 3.92 0 0 0 0 5.544a1 1 0 1 1-1.415 1.414a5.92 5.92 0 0 1 0-8.372a1 1 0 0 1 1.415 0m6.958 0a5.92 5.92 0 0 1 0 8.372a1 1 0 0 1-1.414-1.414a3.92 3.92 0 0 0 0-5.544a1 1 0 0 1 1.414-1.414m-4.186 2.77a1.5 1.5 0 1 1 0 3a1.5 1.5 0 0 1 0-3"
                  />
                </svg>
                <div>Live</div>
              </div>
            ) : (
              <div className="flex space-x-1">
                <svg
                  className="text-rose-400"
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="currentColor"
                    d="M3.28 2.22a.75.75 0 1 0-1.06 1.06l2.203 2.203c-3.393 3.93-3.224 9.872.506 13.602a1 1 0 0 0 1.414-1.415a8.004 8.004 0 0 1-.501-10.768l1.52 1.52a5.92 5.92 0 0 0 .533 7.763A1 1 0 0 0 9.31 14.77a3.92 3.92 0 0 1-.513-4.913l1.835 1.836a1.503 1.503 0 0 0 1.45 1.889q.201 0 .388-.051l8.25 8.25a.75.75 0 1 0 1.06-1.061zm15.748 13.626l1.462 1.462c2.414-3.861 1.942-9.012-1.415-12.37a1 1 0 1 0-1.415 1.415a8.01 8.01 0 0 1 1.368 9.493m-3.098-3.098l1.591 1.591a5.92 5.92 0 0 0-1.253-6.527a1 1 0 1 0-1.414 1.414a3.92 3.92 0 0 1 1.076 3.522"
                  />
                </svg>
                <div className="">Offline</div>
              </div>
            )}
          </Badge>
          <MediaPlayer />
        </div>
        {/* Chat input at bottom of left section */}
        <div className="flex-shrink-0">
          <Chat />
        </div>
      </div>

      {/* Right Section: Conversation Control with Scrolling */}
      <div className="flex-1 flex flex-col min-h-0 max-h-full overflow-hidden">
        <div className="flex-1 min-h-0 max-h-full overflow-hidden">
          <ChatMessages />
        </div>
      </div>
    </div>
  );
}