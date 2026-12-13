import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useRoom } from '@/hooks/useRoom';
import { usePanicClose } from '@/hooks/usePanicClose';
import { useTheme } from '@/hooks/useTheme';
import { RoomHeader } from '@/components/shareroom/RoomHeader';
import { MessageBubble } from '@/components/shareroom/MessageBubble';
import { ChatInput } from '@/components/shareroom/ChatInput';
import { FakeScreen } from '@/components/shareroom/FakeScreen';
import { ParticipantsList } from '@/components/shareroom/ParticipantsList';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Room = () => {
  const params = useParams<{ code: string }>();
  const code = params?.code;
  const searchParams = useSearchParams();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const username = searchParams.get('username');
  const [replyTo, setReplyTo] = useState<{ id: string; username: string; content: string } | null>(null);
  const [fakeMode, setFakeMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [accessChecked, setAccessChecked] = useState(false);

  const {
    room,
    messages,
    participants,
    participant,
    isHost,
    loading,
    error,
    sendMessage,
    sendFile,
    toggleLock,
    deleteMessage,
    muteUser,
    kickUser,
    leaveRoom,
  } = useRoom(code || null, username);

  // Panic close handler
  usePanicClose(async () => {
    await leaveRoom();
  });

  // Room access guard - simplified for localStorage
  useEffect(() => {
    if (!username) {
      router.replace(`/?code=${code}`);
      return;
    }
    setAccessChecked(true);
  }, [code, username, router]);

  // Track scroll position with throttling for better performance
  const handleScroll = useCallback(() => {
    if (messagesContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
      const threshold = 150;
      setIsAtBottom(scrollHeight - scrollTop - clientHeight < threshold);
    }
  }, []);

  // Throttled scroll handler for performance
  const throttledHandleScroll = useCallback(() => {
    let ticking = false;
    return () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };
  }, [handleScroll]);

  // Auto scroll to bottom only when user is at bottom
  useEffect(() => {
    if (isAtBottom && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isAtBottom]);

  const handleSend = async (content: string) => {
    await sendMessage(content, replyTo?.id);
    setReplyTo(null);
    // Scroll to bottom after sending
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleBack = async () => {
    await leaveRoom();
    router.replace('/');
  };

  const scrollToMessage = useCallback((id: string) => {
    const element = document.getElementById(`message-${id}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('bg-primary/10');
      setTimeout(() => element.classList.remove('bg-primary/10'), 2000);
    }
  }, []);

  // Fake mode
  if (fakeMode) {
    return (
      <div onClick={() => setFakeMode(false)} className="cursor-pointer">
        <FakeScreen />
      </div>
    );
  }

  if (!username || !accessChecked) {
    return null;
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-mono-0 px-4">
        <div className="text-center space-y-3 max-w-sm">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
          <h2 className="text-lg font-semibold text-mono-800">{error}</h2>
          <p className="text-mono-500 text-sm">
            The room may have been deleted or you may have been banned.
          </p>
          <Button onClick={() => router.replace('/')} variant="outline" className="border-mono-300 bg-mono-100 hover:bg-mono-200 text-mono-800">
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#161618] relative overflow-hidden chatroom-geist">
      {/* Your Content Here */}
      <div className="h-screen flex flex-col relative z-10">
        {/* Header */}
        <RoomHeader
          roomCode={room?.code || (code ? code.toUpperCase() : '')}
          roomName={room?.name || `${username}'s Room`}
          isLocked={room?.is_locked ?? false}
          isHost={isHost}
          participantCount={participants.length}
          participants={participants}
          currentUserId={participant?.id ?? null}
          hostFingerprint={room?.host_fingerprint ?? ''}
          theme={theme}
          onBack={handleBack}
          onToggleLock={toggleLock}
          onToggleTheme={toggleTheme}
          onKickUser={(id) => kickUser(id, true)}
        />

        {/* Main content area with max-width */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Messages */}
          <div
            ref={messagesContainerRef}
            onScroll={throttledHandleScroll()}
            className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 will-change-scroll"
            style={{
              WebkitOverflowScrolling: 'touch',
              paddingBottom: 'calc(4.5rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            <div className="max-w-[95%] sm:max-w-[780px] mx-auto w-full px-2 sm:px-4 py-2 sm:py-4">
              <div className="flex flex-col">
                {!loading && messages.length === 0 && (
                  <div className="text-center py-8 sm:py-12 text-mono-500">
                    <p className="text-sm">No messages yet. Start the conversation!</p>
                  </div>
                )}
                {messages.map((message, index) => {
                  const nextMessage = messages[index + 1];
                  const prevMessage = messages[index - 1];
                  const isLastInGroup = !nextMessage || nextMessage.participant_id !== message.participant_id;
                  const isFirstInGroup = !prevMessage || prevMessage.participant_id !== message.participant_id;

                  return (
                    <MessageBubble
                      key={message.id}
                      isLastInGroup={isLastInGroup}
                      isFirstInGroup={isFirstInGroup}
                      message={message}
                      isOwn={message.participant_id === participant?.id}
                      isHost={isHost}
                      replyMessage={
                        message.reply_to_id
                          ? messages.find((m) => m.id === message.reply_to_id) || null
                          : null
                      }
                      onReply={() =>
                        setReplyTo({
                          id: message.id,
                          username: message.username,
                          content: message.content || '',
                        })
                      }
                      onDelete={isHost || message.participant_id === participant?.id ? () => deleteMessage(message.id) : undefined}
                      onMuteUser={message.participant_id ? () => muteUser(message.participant_id!) : undefined}
                      onKickUser={message.participant_id ? () => kickUser(message.participant_id!, true) : undefined}
                      onScrollToMessage={scrollToMessage}
                    />
                  );
                })}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            </div>
          </div>

          {/* Input - floating at bottom */}
          <div
            className="fixed bottom-0 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-[95%] sm:max-w-[780px] px-2 sm:px-4"
            style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <ChatInput
              onSend={handleSend}
              onFileUpload={sendFile}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
              disabled={participant?.is_muted}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Room;
