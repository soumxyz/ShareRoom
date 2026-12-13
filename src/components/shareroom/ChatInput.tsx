import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { SmoothTextarea } from '@/components/ui/smooth-input';
import { Code, X, ArrowUp, Plus, Paperclip, Image as ImageIcon, Smile } from 'lucide-react';
import { LoaderOne } from '@/components/ui/loader';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

interface ChatInputProps {
  onSend: (content: string) => void;
  onFileUpload: (file: File, onProgress: (pct: number) => void) => Promise<void>;
  replyTo?: { id: string; username: string; content: string } | null;
  onCancelReply?: () => void;
  disabled?: boolean;
}

export const ChatInput = ({
  onSend,
  onFileUpload,
  replyTo,
  onCancelReply,
  disabled,
}: ChatInputProps) => {
  const [message, setMessage] = useState('');
  const [codeMode, setCodeMode] = useState(false);
  const [showCodePopup, setShowCodePopup] = useState(false);
  const [pastedImage, setPastedImage] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [fileProgress, setFileProgress] = useState<number | null>(null); // null=idle, 0–100=progress
  const [fileProgressName, setFileProgressName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const newHeight = Math.min(el.scrollHeight, 160);
    el.style.height = newHeight + 'px';
    setIsExpanded(newHeight > 40); // 40px threshold to account for new padding
  }, []);

  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setShowCodePopup(true);
    const timer = setTimeout(() => setShowCodePopup(false), 2500);
    return () => clearTimeout(timer);
  }, [codeMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;

    setSending(true);
    try {
      if (pastedImage) {
        setFileProgressName(pastedImage.name || 'image');
        setFileProgress(0);
        await onFileUpload(pastedImage, (pct) => setFileProgress(pct));
        setPastedImage(null);
        setFileProgress(null);
      } else if (message.trim() && !disabled) {
        if (codeMode) {
          const codeBlock = `\`\`\`\n${message}\n\`\`\``;
          await onSend(codeBlock);
        } else {
          await onSend(message.trim());
        }
        setMessage('');
        setIsExpanded(false);
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
      }
    } finally {
      setSending(false);
      setFileProgress(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            setPastedImage(file);
            e.preventDefault();
          }
        }
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;

    setFileProgressName(file.name);
    setFileProgress(0);
    try {
      await onFileUpload(file, (pct) => setFileProgress(pct));
    } finally {
      setFileProgress(null);
      setFileProgressName('');
    }
  };

  const isSendingFile = fileProgress !== null;

  return (
    <div className="py-1.5 sm:py-3">

      {/* Code Mode Pill Popup - Portaled to top of window */}
      {typeof document !== 'undefined' && createPortal(
        <div 
          className={`fixed top-[74px] sm:top-[84px] left-1/2 transform -translate-x-1/2 z-[9999] transition-all duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${showCodePopup ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-8 opacity-0 scale-95 pointer-events-none'}`}
        >
          <div
            className="rounded-full bg-[#2b2b30]/85 backdrop-blur-2xl backdrop-saturate-150 border border-white/[0.14] shadow-[0_8px_28px_rgba(0,0,0,0.35)] px-4 sm:px-[20px] py-2 sm:py-[10px] text-[13px] sm:text-[14px] text-white flex items-center gap-[8px] whitespace-nowrap"
            style={{
              fontWeight: 500,
              fontFamily: 'var(--font-geist-sans), ui-sans-serif, system-ui, -apple-system, sans-serif',
            }}
          >
            <Code className={`w-[18px] h-[18px] relative z-10 ${codeMode ? 'text-violet-200' : 'text-white/60'}`} strokeWidth={2.5} />
            <span className="relative z-10" style={{ letterSpacing: '-0.01em' }}>{codeMode ? 'Code Mode ON' : 'Code Mode OFF'}</span>
          </div>
        </div>,
        document.body
      )}

      {/* File send progress indicator */}
      {isSendingFile && (
        <div className="mb-2 px-3 py-2 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Paperclip className="w-3.5 h-3.5 text-white/60 shrink-0" />
              <span className="text-xs text-white/80 truncate">{fileProgressName}</span>
            </div>
            <span className="text-xs text-white/60 shrink-0 ml-2">
              {fileProgress! < 95 ? `${Math.round(fileProgress!)}%` : 'Saving…'}
            </span>
          </div>
          {/* Progress bar */}
          <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-violet-300 rounded-full transition-all duration-150 ease-out"
              style={{ width: `${fileProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Pasted image preview */}
      {pastedImage && !isSendingFile && (
        <div className="mb-2 p-2.5 bg-white/[0.06] backdrop-blur-2xl border border-white/[0.11] rounded-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-white/70">Image ready to send</span>
            <Button size="sm" variant="ghost" onClick={() => setPastedImage(null)} className="h-6 w-6 p-0 text-white/60 hover:text-white hover:bg-white/10 rounded-full">
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
          <img
            src={URL.createObjectURL(pastedImage)}
            alt="Pasted screenshot"
            className="max-w-full max-h-32 rounded-xl object-contain"
          />
        </div>
      )}

      <div className="flex items-end gap-2 sm:gap-3 w-full pb-1 sm:pb-2">
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isSendingFile}
          aria-label="Attach file"
          className="shrink-0 h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-full bg-white/[0.06] hover:bg-white/[0.11] active:scale-95 backdrop-blur-2xl backdrop-saturate-150 border border-white/[0.11] shadow-[0_8px_28px_rgba(0,0,0,0.35)] text-white flex items-center justify-center transition-colors duration-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <Plus className="w-5 h-5 text-white" strokeWidth={2.2} />
        </button>

        <form onSubmit={handleSubmit} className="flex-1 flex items-end gap-2 sm:gap-3 min-w-0">
          <div
            className={cn(
              'flex-1 flex flex-col min-w-0 backdrop-blur-2xl backdrop-saturate-150 border shadow-[0_8px_28px_rgba(0,0,0,0.35)] transition-colors duration-200',
              codeMode
                ? 'border-violet-300/25 bg-violet-300/[0.08] hover:bg-violet-300/[0.11] focus-within:bg-violet-300/[0.13] focus-within:border-violet-200/35'
                : 'bg-white/[0.06] hover:bg-white/[0.08] focus-within:bg-white/[0.10] border-white/[0.11] focus-within:border-white/20',
              replyTo || isExpanded ? 'rounded-[22px]' : 'rounded-full'
            )}
          >
            {replyTo && (
              <div className="w-full px-2 pt-2 pb-0.5 relative z-10">
                <div className="flex items-center justify-between gap-2 rounded-[14px] bg-white/[0.05] border border-white/[0.08] border-l-[3px] border-l-violet-300 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-semibold text-violet-200 truncate leading-tight">
                      {replyTo.username}
                    </div>
                    <div className="text-[12px] text-white/65 truncate mt-0.5 leading-snug">
                      {replyTo.content || 'Attachment'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelReply}
                    aria-label="Cancel reply"
                    className="h-6 w-6 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="w-full flex items-center min-w-0">
              <SmoothTextarea
                ref={textareaRef}
                value={message}
                onChange={(e) => { setMessage(e.target.value); resizeTextarea(); }}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={codeMode ? 'Paste or write code...' : 'Message...'}
                disabled={disabled || isSendingFile}
                className={cn(
                  'flex-1 relative z-10 min-h-[44px] sm:min-h-[46px] max-h-[160px] py-[12px] sm:py-[13px] pl-4 sm:pl-5 pr-1 sm:pr-2 resize-none bg-transparent text-white outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 border-0 text-[15px] leading-5',
                  isExpanded ? 'overflow-y-auto' : 'overflow-hidden',
                  codeMode
                    ? 'font-mono placeholder:font-mono placeholder:text-violet-200/50'
                    : 'placeholder:text-white/45'
                )}
                rows={1}
                style={{ WebkitAppearance: 'none', height: 'auto' }}
              />
              <div className="flex items-center pr-2.5 sm:pr-3 py-1.5 sm:py-2 shrink-0 relative z-10">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon" 
                  className={`h-8 w-8 rounded-full transition-colors ${codeMode ? 'text-violet-200 hover:text-violet-100 hover:bg-violet-300/15' : 'text-white/55 hover:text-white hover:bg-white/10'}`} 
                  onClick={() => setCodeMode(!codeMode)}
                >
                  <Code className="w-5 h-5" strokeWidth={2.2} />
                </Button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={disabled || isSendingFile || (!message.trim() && !pastedImage) || sending}
            aria-label="Send message"
            className="shrink-0 h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] rounded-full bg-[#8B5CF6]/75 hover:bg-[#8B5CF6]/90 active:scale-95 backdrop-blur-2xl backdrop-saturate-150 border border-violet-300/40 shadow-[0_8px_24px_rgba(0,0,0,0.35)] text-white flex items-center justify-center transition-colors duration-200 disabled:opacity-75 disabled:hover:bg-[#8B5CF6]/75 cursor-pointer disabled:cursor-not-allowed"
          >
            {sending || isSendingFile ? <LoaderOne className="text-white h-5 w-5" /> : <ArrowUp className="w-5 h-5 text-white" strokeWidth={2.4} />}
          </button>
        </form>
      </div>
    </div>
  );
};
