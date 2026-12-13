import { useState } from 'react';
import { ChevronLeft, Copy, Check, Lock, Unlock, Users, ChevronRight, MoreHorizontal, UserX, Crown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { GlassButton } from '@/components/liquid-glass';
import {
  GlassMenu,
  GlassMenuContent,
  GlassMenuItem,
  GlassMenuSeparator,
  GlassMenuTrigger,
} from '@/components/liquid-glass/glass-menu';

interface RoomParticipant {
  id: string;
  username: string;
  fingerprint: string;
  is_muted?: boolean;
}

interface RoomHeaderProps {
  roomCode: string;
  roomName: string;
  isLocked: boolean;
  isHost: boolean;
  participantCount: number;
  participants: RoomParticipant[];
  currentUserId?: string | null;
  hostFingerprint?: string;
  theme: 'dark' | 'light';
  onBack: () => void;
  onToggleLock: () => void;
  onToggleTheme: () => void;
  onKickUser?: (participantId: string) => void;
}

export const RoomHeader = ({
  roomCode,
  roomName,
  isLocked,
  isHost,
  participantCount,
  participants,
  currentUserId,
  hostFingerprint,
  onBack,
  onToggleLock,
  onKickUser,
}: RoomHeaderProps) => {
  const [copied, setCopied] = useState(false);
  const [showMembers, setShowMembers] = useState(false);

  const copyCode = async () => {
    await navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fontStyle = { fontFamily: 'var(--font-geist-sans), ui-sans-serif, system-ui, -apple-system, sans-serif' };

  return (
    <header
      className="sticky top-0 z-50 shrink-0 flex items-center justify-between px-3.5 sm:px-6 bg-[#161618]/80 backdrop-blur-[20px] supports-[backdrop-filter]:bg-[#161618]/65"
      style={{ 
        height: 'calc(64px + env(safe-area-inset-top, 0px))',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        borderBottom: '1px solid rgba(255,255,255,0.08)'
      }}
    >
      {/* LEFT - Back Button */}
      <div className="flex-1 flex justify-start min-w-0">
        <GlassButton
          type="button"
          material="regular"
          onClick={onBack}
          aria-label="Leave room"
          className="w-[36px] h-[36px] p-0 shrink-0"
        >
          <ChevronLeft className="w-[20px] h-[20px] text-white relative z-10" strokeWidth={2} />
        </GlassButton>
      </div>

      {/* CENTER - Room Info */}
      <div className="flex flex-col items-center justify-center pointer-events-none min-w-0 max-w-[56vw] sm:max-w-[340px] px-2" style={fontStyle}>
        <h1 
          className="text-white text-[16px] sm:text-[17px] leading-tight truncate w-full text-center" 
          style={{ letterSpacing: '-0.04em', fontWeight: 600 }}
        >
          {roomName}
        </h1>
        <div className="flex items-center gap-[4px] mt-[2px]">
          <div className="w-[6px] h-[6px] rounded-full bg-[#34C759]" />
          <span 
            className="text-white/60 text-[12px]"
            style={{ fontWeight: 500, letterSpacing: '-0.01em' }}
          >
            {participantCount} online
          </span>
        </div>
      </div>

      {/* RIGHT - Overflow Menu */}
      <div className="flex-1 flex justify-end">
        <GlassMenu
          onOpenChange={(open) => {
            if (!open) setShowMembers(false);
          }}
        >
          <GlassMenuTrigger aria-label="Room options" className="w-[36px] h-[36px] px-0">
            <MoreHorizontal className="w-[20px] h-[20px] text-white" strokeWidth={2} />
          </GlassMenuTrigger>
          <GlassMenuContent align="end" className="w-[min(280px,calc(100vw-1.5rem))]" style={fontStyle}>
            {/* 1. Room Code */}
            <GlassMenuItem
              onClick={copyCode}
              className="h-[52px] px-3.5 justify-between group"
            >
              <div className="flex items-center gap-3 text-white">
                {copied ? (
                  <Check className="w-[18px] h-[18px] text-violet-300" strokeWidth={2} />
                ) : (
                  <Copy className="w-[18px] h-[18px] text-white/60 group-hover:text-white transition-colors" strokeWidth={2} />
                )}
                <span className="text-[15px] font-medium" style={{ letterSpacing: '-0.01em' }}>Room Code</span>
              </div>
              <span className="text-[15px] text-white/60 tracking-wide uppercase font-mono">{roomCode}</span>
            </GlassMenuItem>

            {/* 2. Members */}
            <GlassMenuItem
              closeOnSelect={false}
              onClick={() => setShowMembers((prev) => !prev)}
              className="h-[52px] px-3.5 justify-between group"
            >
              <div className="flex items-center gap-3 text-white">
                <Users className="w-[18px] h-[18px] text-white/60 group-hover:text-white transition-colors" strokeWidth={2} />
                <span className="text-[15px] font-medium" style={{ letterSpacing: '-0.01em' }}>Members</span>
              </div>
              <div className="flex items-center gap-1.5 text-white/60">
                <span className="text-[14px]">{participantCount} online</span>
                <ChevronRight
                  className={`w-[16px] h-[16px] text-white/40 transition-transform duration-200 ${showMembers ? 'rotate-90 text-white/75' : ''}`}
                  strokeWidth={2}
                />
              </div>
            </GlassMenuItem>

            <AnimatePresence initial={false}>
              {showMembers && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mx-1.5 mb-1 max-h-[210px] overflow-y-auto rounded-[14px] bg-white/[0.04] border border-white/10 p-1.5 flex flex-col gap-1">
                    {participants.length === 0 ? (
                      <div className="px-2.5 py-2 text-xs text-white/50 text-center">
                        No members yet
                      </div>
                    ) : (
                      participants.map((p) => {
                        const isCurrentUser = currentUserId ? p.id === currentUserId : false;
                        const isParticipantHost = hostFingerprint ? p.fingerprint === hostFingerprint : false;
                        const canKick = isHost && !isCurrentUser && !isParticipantHost && Boolean(onKickUser);

                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 hover:bg-white/[0.06] transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-violet-300/20 border border-violet-200/30 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                                {(p.username?.[0] || '?').toUpperCase()}
                              </div>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[14px] font-medium text-white truncate">
                                  {p.username}
                                </span>
                                {isCurrentUser && (
                                  <span className="text-[11px] text-white/45 shrink-0">(you)</span>
                                )}
                                {isParticipantHost && (
                                  <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                )}
                              </div>
                            </div>

                            {canKick && (
                              <button
                                type="button"
                                onClick={() => onKickUser?.(p.id)}
                                aria-label={`Kick ${p.username}`}
                                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-red-300 bg-red-500/15 hover:bg-red-500/30 border border-red-400/25 transition-colors cursor-pointer shrink-0"
                              >
                                <UserX className="w-3.5 h-3.5" />
                                <span>Kick</span>
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 3. Host Controls */}
            {isHost && (
              <>
                <GlassMenuSeparator />
                <GlassMenuItem
                  onClick={onToggleLock}
                  destructive={isLocked}
                  className="h-[52px] px-3.5 justify-between group"
                >
                  <div className="flex items-center gap-3">
                    {isLocked ? (
                      <Lock className="w-[18px] h-[18px] text-red-400" strokeWidth={2} />
                    ) : (
                      <Unlock className="w-[18px] h-[18px] text-white/60 group-hover:text-white transition-colors" strokeWidth={2} />
                    )}
                    <span className="text-[15px] font-medium" style={{ letterSpacing: '-0.01em' }}>
                      {isLocked ? 'Unlock Room' : 'Lock Room'}
                    </span>
                  </div>
                  <ChevronRight className="w-[18px] h-[18px] text-white/40" strokeWidth={2} />
                </GlassMenuItem>
              </>
            )}
          </GlassMenuContent>
        </GlassMenu>
      </div>
    </header>
  );
};
