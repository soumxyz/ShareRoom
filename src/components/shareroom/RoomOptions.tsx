import { useState, useRef, useEffect } from 'react';
import { Plus, LogIn, ArrowRight, ArrowLeft, Loader2, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { SmoothInput } from '@/components/ui/smooth-input';
import { GlassActionButton, GlassButton, getLiquidGlassClasses } from '@/components/liquid-glass';
import { cn } from '@/lib/utils';

interface RoomOptionsProps {
  onCreateRoom: () => Promise<string | undefined>;
  onJoinRoom: (code: string) => void;
  onGoToRoom: (code?: string) => void;
  mode: 'choose' | 'join' | 'created';
  setMode: (mode: 'choose' | 'join' | 'created') => void;
  createdRoomCode?: string;
  loading?: boolean;
}

export const RoomOptions = ({
  onCreateRoom,
  onJoinRoom,
  onGoToRoom,
  mode,
  setMode,
  createdRoomCode,
  loading,
}: RoomOptionsProps) => {
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode === 'join') {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [mode]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError('Room code must be 6 characters');
      return;
    }

    setJoining(true);
    setError('');
    try {
      const { data: room, error: fetchError } = await supabase
        .from('rooms')
        .select('id, is_locked')
        .eq('code', code)
        .maybeSingle();

      if (fetchError) throw fetchError;
      if (!room) {
        setError('Room not found. Please check the code.');
        setJoining(false);
        return;
      }
      if (room.is_locked) {
        setError('This room is locked.');
        setJoining(false);
        return;
      }
      onJoinRoom(code);
    } catch (err) {
      setError('Failed to join room. Please try again.');
      setJoining(false);
    }
  };

  const copyCode = async () => {
    if (!createdRoomCode) return;
    try {
      await navigator.clipboard.writeText(createdRoomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center relative">
      <AnimatePresence mode="wait">
        {mode === 'created' ? (
          /* Created State: Morphed in-place into identical horizontal pill bar */
          <motion.div
            key="created-mode"
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 4 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            className="w-full max-w-[360px] sm:max-w-[440px] px-1 sm:px-0 flex flex-col items-center relative"
          >
            <div className="w-full flex items-center gap-2.5 sm:gap-3 select-none">
              {/* Room Code Display + Copy Pill */}
              <div
                onClick={copyCode}
                className={cn(
                  getLiquidGlassClasses('regular', false),
                  'flex-1 min-w-0 h-[56px] sm:h-[60px] px-5 sm:px-6 hover:bg-white/[0.06] hover:border-white/25 flex items-center justify-center gap-2.5 cursor-pointer group'
                )}
                title="Click to copy"
              >
                <span className="font-mono font-semibold text-base sm:text-lg text-white tracking-[0.2em] sm:tracking-[0.25em] relative z-10">
                  {createdRoomCode}
                </span>
                <div className="w-7 h-7 rounded-full bg-white/10 group-hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/75 group-hover:text-white transition-all shrink-0 relative z-10">
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" strokeWidth="2.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth="2" />
                  )}
                </div>
              </div>

              {/* Submit / Go to Room Arrow Button */}
              <GlassButton
                material="tinted"
                onClick={() => onGoToRoom()}
                type="button"
                aria-label="Go to Room"
                className="w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] p-0 bg-white/[0.09] hover:bg-white/[0.16] shrink-0"
              >
                <ArrowRight className="w-5 h-5 text-white relative z-10" strokeWidth="2.2" />
              </GlassButton>
            </div>
          </motion.div>
        ) : mode === 'choose' ? (
          <motion.div
            key="choose-mode"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row items-center gap-3.5 sm:gap-5 w-full max-w-[360px] sm:max-w-none sm:w-auto px-1 sm:px-0"
          >
            {/* Create Room Action Button (no arrow) */}
            <GlassActionButton
              material="tinted"
              pendingLabel="Creating"
              successLabel="Created"
              onAction={onCreateRoom}
              onSuccessComplete={(code) => {
                if (typeof code === 'string' && code) {
                  onGoToRoom(code);
                }
              }}
              className="w-full sm:w-[210px] md:w-[220px] h-[56px] sm:h-[60px] px-6 font-sans font-medium text-[15px] sm:text-[16px] tracking-[-0.01em] shrink-0"
            >
              Create Room
            </GlassActionButton>

            {/* Join Room Button */}
            <motion.button
              layout
              onClick={() => {
                setMode('join');
                setError('');
              }}
              disabled={loading}
              className={cn(
                getLiquidGlassClasses('regular', !loading),
                'w-full sm:w-[210px] md:w-[220px] h-[56px] sm:h-[60px] px-6 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 select-none group shrink-0'
              )}
            >
              <span className="font-sans font-medium text-[15px] sm:text-[16px] text-white tracking-[-0.01em] relative z-10">
                Join Room
              </span>
              <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 group-hover:text-white transition-all shrink-0 relative z-10" strokeWidth="2.2" />
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            key="join-mode"
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 4 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            className="w-full max-w-[360px] sm:max-w-[440px] px-1 sm:px-0 flex flex-col items-center relative"
          >
            <form
              onSubmit={handleJoin}
              className="w-full flex items-center gap-2.5 sm:gap-3 select-none"
            >
              {/* Input Pill for Room Code */}
              <div
                className={cn(
                  getLiquidGlassClasses('regular', false),
                  'flex-1 min-w-0 h-[56px] sm:h-[60px] px-5 sm:px-6 hover:bg-white/[0.06] hover:border-white/25 focus-within:bg-white/[0.07] focus-within:border-white/35 flex items-center'
                )}
              >
                <SmoothInput
                  ref={inputRef}
                  type="text"
                  value={roomCode}
                  onChange={(e) => {
                    setRoomCode(e.target.value.toUpperCase().slice(0, 6));
                    setError('');
                  }}
                  placeholder="Room code goes here"
                  maxLength={6}
                  className="w-full h-full bg-transparent border-none text-white placeholder:text-white/45 font-mono font-medium text-base sm:text-lg tracking-[0.15em] sm:tracking-[0.2em] uppercase focus:outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal relative z-10"
                />
              </div>

              {/* Submit Arrow Button */}
              <GlassButton
                material="tinted"
                type="submit"
                disabled={loading || joining || roomCode.trim().length !== 6}
                aria-label="Submit room code"
                className="w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] p-0 bg-white/[0.09] hover:bg-white/[0.16] disabled:hover:bg-white/[0.09] shrink-0"
              >
                {joining ? (
                  <Loader2 className="w-5 h-5 animate-spin text-white relative z-10" />
                ) : (
                  <ArrowRight className="w-5 h-5 text-white relative z-10" strokeWidth="2.2" />
                )}
              </GlassButton>
            </form>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute -bottom-7 text-xs sm:text-sm text-red-400 font-medium tracking-tight text-center max-w-full px-2"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
