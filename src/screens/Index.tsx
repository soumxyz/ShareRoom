import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { UsernameForm } from '@/components/shareroom/UsernameForm';
import { RoomOptions } from '@/components/shareroom/RoomOptions';
import { getFingerprint, generateRoomCode } from '@/lib/fingerprint';

import { FlipWordsDemo } from '@/components/ui/flip-words-demo';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion, LayoutGroup } from 'framer-motion';
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass';


type Step = 'username' | 'options';
type OptionsMode = 'choose' | 'join' | 'created';

const Index = () => {
  const [step, setStep] = useState<Step>('username');
  const [optionsMode, setOptionsMode] = useState<OptionsMode>('choose');
  const [username, setUsername] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Check for deep link
  useEffect(() => {
    const code = searchParams.get('code');
    if (code) {
      setJoinCode(code.toUpperCase());
    }
  }, [searchParams]);

  // Load saved username
  useEffect(() => {
    const saved = localStorage.getItem('shareroom_username');
    if (saved) {
      setUsername(saved);
    }
  }, []);

  const handleUsernameSubmit = (name: string) => {
    setUsername(name);
    localStorage.setItem('shareroom_username', name);

    // If we have a join code from deep link, go directly to room
    if (joinCode) {
      router.push(`/room/${joinCode}?username=${encodeURIComponent(name)}`);
    } else {
      setStep('options');
      setOptionsMode('choose');
    }
  };

  const handleCreateRoom = async (): Promise<string | undefined> => {
    setLoading(true);
    try {
      const fingerprint = await getFingerprint();
      const code = generateRoomCode();

      const { data: newRoom, error } = await supabase
        .from('rooms')
        .insert({
          code,
          name: `${username}'s Room`,
          host_fingerprint: fingerprint,
        })
        .select()
        .single();

      if (error) throw error;

      setRoomCode(newRoom.code);
      try {
        sessionStorage.setItem(
          `shareroom_room_${newRoom.code}`,
          JSON.stringify({ room: newRoom, fingerprint })
        );
      } catch {
        // Ignore storage errors
      }
      router.prefetch(`/room/${newRoom.code}?username=${encodeURIComponent(username)}`);
      return newRoom.code;
    } catch (err) {
      console.error('Failed to create room:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = (code: string) => {
    router.push(`/room/${code}?username=${encodeURIComponent(username)}`);
  };

  const handleGoToRoom = (codeOverride?: string) => {
    const targetCode = codeOverride || roomCode;
    router.push(`/room/${targetCode}?username=${encodeURIComponent(username)}`);
  };

  const handleBack = () => {
    if (step === 'options') {
      if (optionsMode === 'join' || optionsMode === 'created') {
        setOptionsMode('choose');
        setRoomCode('');
      } else {
        setStep('username');
      }
    }
  };

  return (
    <div className="min-h-screen supports-[height:100dvh]:min-h-dvh w-full relative overflow-x-hidden bg-[#0a0812] flex flex-col justify-between">
      {/* Blurred Background Image */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
      >
        <div
          className="w-full h-full bg-cover bg-center bg-no-repeat scale-105 blur-sm"
          style={{ backgroundImage: "url('/bg-image.webp')" }}
        />
        <div className="absolute inset-0 bg-black/20" />
      </div>
      {/* Top Bar: Back Button when not on initial step */}
      <header
        className="relative z-20 w-full flex items-center justify-between px-4 sm:px-12 lg:px-16 pt-5 sm:pt-10 shrink-0 min-h-[56px] sm:min-h-[64px]"
        style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top, 0px))' }}
      >
        {step !== 'username' ? (
          <GlassButtonGroup material="clear" aria-label="Navigation">
            <GlassButtonGroupItem
              reveal="Back"
              onClick={handleBack}
              aria-label="Go back"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2.2} />
            </GlassButtonGroupItem>
          </GlassButtonGroup>
        ) : (
          <div />
        )}
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-4 sm:pt-10 pb-8 sm:pb-16 min-h-0">
        <div className="w-full max-w-4xl flex flex-col items-center">
          <LayoutGroup id="room-selection-flow">
            {step === 'username' ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key="step-username"
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full flex flex-col items-center"
                >
                  {/* H1 Heading - Responsive across small phones and desktop */}
                  <h1
                    className="font-sans font-medium text-center tracking-[-0.06em] flex flex-col items-center select-none max-w-full"
                    style={{
                      fontSize: 'clamp(28px, 6.2vw, 64px)',
                      lineHeight: '1.06',
                      letterSpacing: '-0.055em',
                    }}
                  >
                    <span className="text-white block">
                      <FlipWordsDemo />
                    </span>
                    <span className="text-white/65 block font-normal sm:font-medium">
                      and anonymously
                    </span>
                  </h1>

                  {/* Gap to Body */}
                  <p
                    className="mt-4 sm:mt-6 font-sans font-normal text-white/75 text-center max-w-[480px] mx-auto leading-relaxed px-2"
                    style={{
                      fontSize: 'clamp(14px, 1.2vw, 17px)',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    Create temporary chat rooms for sharing files, images, code snippets, and documents. No signup required.
                  </p>

                  {/* Gap to Input */}
                  <div className="mt-7 sm:mt-9 w-full flex justify-center px-1 sm:px-2">
                    <UsernameForm onSubmit={handleUsernameSubmit} initialValue={username} />
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <motion.div
                key="step-options"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full flex flex-col items-center text-center"
              >
                <div className="select-none max-w-full px-2">
                  <p className="font-sans font-normal text-white/65 text-base sm:text-lg tracking-[-0.01em]">
                    Good to see you,
                  </p>
                  <h2
                    className="mt-1 font-sans font-medium text-white tracking-[-0.05em] leading-tight max-w-full break-words"
                    style={{
                      fontSize: 'clamp(32px, 5.2vw, 68px)',
                    }}
                  >
                    {username}
                  </h2>
                  <p className="mt-2 font-sans font-normal text-white/65 text-sm sm:text-base tracking-[-0.01em]">
                    What would you like to do today?
                  </p>
                </div>

                {/* Buttons Row / In-Place Morphed Pill Bar */}
                <div className="mt-7 sm:mt-10 w-full flex justify-center">
                  <RoomOptions
                    onCreateRoom={handleCreateRoom}
                    onJoinRoom={handleJoinRoom}
                    onGoToRoom={handleGoToRoom}
                    mode={optionsMode}
                    setMode={setOptionsMode}
                    createdRoomCode={roomCode}
                    loading={loading}
                  />
                </div>
              </motion.div>
            )}
          </LayoutGroup>
        </div>
      </main>

      {/* Bottom spacer to keep main centered without moving anything */}
      <footer
        className="relative z-20 w-full shrink-0 min-h-[40px] sm:min-h-[64px] pb-4 sm:pb-10 px-4 sm:px-12 lg:px-16 pointer-events-none"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
      />
    </div>
  );
};

export default Index;
