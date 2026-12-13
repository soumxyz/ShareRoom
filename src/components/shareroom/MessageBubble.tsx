import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Reply,
  ExternalLink,
  Download,
  Eye,
  EyeOff,
  FileText,
  File,
  FileArchive,
  FileSpreadsheet,
  FileAudio,
  FileVideo,
  Network,
  Presentation,
  FileCode,
  FileType2,
} from 'lucide-react';
import { CodeBlock } from './CodeBlock';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Message {
  id: string;
  username: string;
  content: string | null;
  message_type: string;
  is_system: boolean;
  reply_to_id: string | null;
  file_url: string | null;
  file_name: string | null;
  file_type: string | null;
  created_at: string;
  participant_id: string | null;
}

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  isHost: boolean;
  isLastInGroup?: boolean;
  isFirstInGroup?: boolean;
  replyMessage?: Message | null;
  onReply: () => void;
  onDelete?: () => void;
  onMuteUser?: () => void;
  onKickUser?: () => void;
  onScrollToMessage?: (id: string) => void;
}

const SENDER_NAME_COLORS = [
  'text-violet-300',
  'text-sky-300',
  'text-emerald-300',
  'text-amber-300',
  'text-rose-300',
  'text-cyan-300',
  'text-fuchsia-300',
];

function getSenderColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return SENDER_NAME_COLORS[Math.abs(hash) % SENDER_NAME_COLORS.length];
}

export const MessageBubble = ({
  message,
  isOwn,
  isHost,
  isLastInGroup = true,
  isFirstInGroup = true,
  replyMessage,
  onReply,
  onDelete,
  onMuteUser,
  onKickUser,
  onScrollToMessage,
}: MessageBubbleProps) => {
  const [showPdfViewer, setShowPdfViewer] = useState(false);

  // System messages - centered, fade in only
  if (message.is_system) {
    return (
      <div className="flex justify-center py-2 animate-message-system">
        <span className="text-[11px] text-mono-500 px-3 py-1">
          {message.content}
        </span>
      </div>
    );
  }

  const time = new Date(message.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const dataUrlToBlobUrl = (url: string, overrideMimeType?: string): string => {
    const [header, base64] = url.split(',');
    const mimeMatch = header.match(/data:([^;]+)/);
    const mimeType = overrideMimeType || mimeMatch?.[1] || 'application/octet-stream';

    const byteCharacters = atob(base64);
    const byteNumbers = new Uint8Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const blob = new Blob([byteNumbers], { type: mimeType });
    return URL.createObjectURL(blob);
  };

  const handleOpenDataUrl = (
    e: React.MouseEvent<HTMLAnchorElement>,
    url: string | null,
    inlineMimeType?: string
  ) => {
    if (!url) return;
    if (url.startsWith('data:')) {
      e.preventDefault();
      try {
        const blobUrl = dataUrlToBlobUrl(url, inlineMimeType);
        window.open(blobUrl, '_blank');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000 * 60);
      } catch (err) {
        console.error('Failed to open file:', err);
        window.open(url, '_blank');
      }
    }
  };

  const handleDownloadFile = async (url: string | null, fileName: string | null) => {
    if (!url) return;
    const downloadName = fileName || 'download';

    const triggerDownload = (href: string, shouldRevoke = false) => {
      const link = document.createElement('a');
      link.href = href;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (shouldRevoke) {
        setTimeout(() => URL.revokeObjectURL(href), 1000 * 30);
      }
    };

    try {
      if (url.startsWith('data:')) {
        const blobUrl = dataUrlToBlobUrl(url);
        triggerDownload(blobUrl, true);
        return;
      }
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      triggerDownload(blobUrl, true);
    } catch {
      triggerDownload(url, false);
    }
  };

  // Parse content for code blocks
  const parseContent = (content: string | null) => {
    if (!content) return [];

    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts: Array<{ type: 'text' | 'code'; content: string; language?: string }> = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: content.slice(lastIndex, match.index).trim(),
        });
      }
      parts.push({
        type: 'code',
        content: match[2].trim(),
        language: match[1],
      });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      const remaining = content.slice(lastIndex).trim();
      if (remaining) {
        parts.push({ type: 'text', content: remaining });
      }
    }

    return parts.length > 0 ? parts : [{ type: 'text' as const, content }];
  };

  const contentParts = parseContent(message.content);
  const hasCode = contentParts.some((p) => p.type === 'code');

  const lowerName = (message.file_name || '').toLowerCase();
  const isPdf = message.file_type?.includes('pdf') || lowerName.endsWith('.pdf');
  const isPptx = lowerName.endsWith('.pptx') || lowerName.endsWith('.ppt');
  const isDocx = lowerName.endsWith('.docx') || lowerName.endsWith('.doc');
  const isSpreadsheet = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls') || lowerName.endsWith('.csv');
  const isArchive = /\.(zip|rar|7z|tar|gz|bz2|xz)$/.test(lowerName);
  const isPkt = lowerName.endsWith('.pkt');
  const isIpynb = lowerName.endsWith('.ipynb');
  const isCodeFile = /\.(py|js|jsx|ts|tsx|java|c|cpp|h|hpp|cs|go|rs|rb|php|sh|sql|json|xml|yaml|yml|html|css|md)$/.test(lowerName);
  const isAudio = message.file_type?.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/.test(lowerName);
  const isVideo = message.file_type?.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi)$/.test(lowerName);
  const isTxt = lowerName.endsWith('.txt');
  const isCsv = lowerName.endsWith('.csv');
  const isTextOpenable = isTxt || isCsv || isCodeFile || isIpynb;
  const canOpenInBrowser = isPdf || isTextOpenable || isAudio || isVideo;
  const isImage =
    message.file_type?.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/.test(lowerName);

  return (
    <div
      id={`message-${message.id}`}
      className={`group flex flex-col ${isOwn ? 'items-end' : 'items-start'} ${isLastInGroup ? 'mb-4' : 'mb-2.5'}`}
    >
      {/* Sender name on top of first message in group (WhatsApp style) */}
      {!isOwn && isFirstInGroup && (
        <div className="flex items-center gap-2 mb-1 ml-2">
          <span className={`text-[12px] font-semibold tracking-[-0.01em] ${getSenderColor(message.username)}`}>
            {message.username}
          </span>
        </div>
      )}

      {/* Reply quote card (WhatsApp style) */}
      {replyMessage && (
        <button
          type="button"
          onClick={() => onScrollToMessage?.(replyMessage.id)}
          className="mb-1.5 max-w-[260px] sm:max-w-[340px] rounded-[14px] bg-white/[0.07] hover:bg-white/[0.11] border border-white/10 border-l-[3px] border-l-violet-300 px-3 py-1.5 text-left transition-colors cursor-pointer"
        >
          <div className={`text-[11px] font-semibold truncate leading-tight ${getSenderColor(replyMessage.username)}`}>
            {replyMessage.username}
          </div>
          <div className="text-[12px] text-white/65 truncate mt-0.5 leading-snug">
            {replyMessage.content || 'Attachment'}
          </div>
        </button>
      )}

      <div className={`flex items-end gap-1 sm:gap-2 ${hasCode ? 'max-w-[96%] sm:max-w-[85%]' : 'max-w-[88%] sm:max-w-[75%]'} ${isOwn ? 'flex-row-reverse ml-auto' : 'flex-row mr-auto'}`}>
        {/* Message bubble */}
        <div className="relative text-sm text-white min-w-0 w-full">
          {/* File message */}
          {message.message_type === 'file' && message.file_url && (
            <div className="space-y-2">
              {isImage ? (
                <div className="relative max-w-full group/img">
                  <img
                    src={message.file_url}
                    alt={message.file_name || 'Shared image'}
                    className="max-w-[230px] sm:max-w-[300px] max-h-[280px] sm:max-h-[300px] object-cover"
                    style={{
                      borderRadius: '24px',
                    }}
                    loading="lazy"
                  />
                  <button
                    type="button"
                    onClick={() => handleDownloadFile(message.file_url, message.file_name)}
                    aria-label={`Download ${message.file_name || 'image'}`}
                    title="Download image"
                    className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="relative max-w-full">
                  <div
                    className={`w-full min-w-[215px] max-w-[260px] sm:w-[290px] sm:max-w-[290px] rounded-[16px] p-2 flex flex-col gap-2 ${
                      isOwn ? 'bg-[#A78BFA] text-[#14121B]' : 'bg-[#E9E9EB] text-[#1D1D1F]'
                    }`}
                    style={{
                      fontFamily: 'var(--font-geist-sans), ui-sans-serif, system-ui, -apple-system, sans-serif',
                    }}
                  >
                    {/* Inner WhatsApp-style document card */}
                    <div
                      className={`rounded-[11px] px-3 py-2.5 flex items-center gap-3 ${
                        isOwn ? 'bg-black/[0.08]' : 'bg-black/[0.06]'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${
                          isOwn ? 'bg-white/45' : 'bg-white/80'
                        }`}
                      >
                        {isPdf ? (
                          <FileText className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-red-500'}`} />
                        ) : isPptx ? (
                          <Presentation className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-orange-500'}`} />
                        ) : isDocx ? (
                          <FileType2 className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-blue-500'}`} />
                        ) : isSpreadsheet ? (
                          <FileSpreadsheet className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-emerald-600'}`} />
                        ) : isArchive ? (
                          <FileArchive className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-amber-600'}`} />
                        ) : isPkt ? (
                          <Network className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-cyan-600'}`} />
                        ) : isIpynb || isCodeFile ? (
                          <FileCode className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-yellow-600'}`} />
                        ) : isAudio ? (
                          <FileAudio className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-purple-600'}`} />
                        ) : isVideo ? (
                          <FileVideo className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-pink-600'}`} />
                        ) : (
                          <File className={`w-5 h-5 ${isOwn ? 'text-[#14121B]' : 'text-gray-600'}`} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-[13.5px] font-medium leading-snug line-clamp-2 break-words ${
                            isOwn ? 'text-[#14121B]' : 'text-[#1D1D1F]'
                          }`}
                        >
                          {message.file_name}
                        </div>
                        <div
                          className={`text-[11px] uppercase tracking-wide mt-0.5 ${
                            isOwn ? 'text-[#14121B]/70' : 'text-[#6E6E73]'
                          }`}
                        >
                          {lowerName.includes('.') ? `${lowerName.split('.').pop()} • Document` : 'Document'}
                        </div>
                      </div>
                    </div>

                    {/* WhatsApp-style full-width bottom action buttons */}
                    <div className="flex items-center gap-1.5">
                      {canOpenInBrowser && (
                        <a
                          href={message.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) =>
                            handleOpenDataUrl(
                              e,
                              message.file_url,
                              isTextOpenable ? 'text/plain;charset=utf-8' : undefined
                            )
                          }
                          className={`flex-1 h-8 rounded-[10px] flex items-center justify-center gap-1.5 text-[13px] font-medium transition-colors ${
                            isOwn
                              ? 'bg-black/[0.08] hover:bg-black/[0.14] text-[#14121B]'
                              : 'bg-black/[0.06] hover:bg-black/[0.11] text-[#1D1D1F]'
                          }`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadFile(message.file_url, message.file_name)}
                        className={`flex-1 h-8 rounded-[10px] flex items-center justify-center gap-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                          isOwn
                            ? 'bg-black/[0.13] hover:bg-black/[0.20] text-[#14121B]'
                            : 'bg-[#A78BFA]/25 hover:bg-[#A78BFA]/35 text-[#5B21B6]'
                        }`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                      {(isPdf || isTxt) && (
                        <button
                          type="button"
                          onClick={() => setShowPdfViewer(!showPdfViewer)}
                          aria-label={showPdfViewer ? 'Hide preview' : 'Preview file'}
                          title={showPdfViewer ? 'Hide preview' : 'Preview'}
                          className={`h-8 w-8 rounded-[10px] flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                            isOwn
                              ? 'bg-black/[0.08] hover:bg-black/[0.14] text-[#14121B]'
                              : 'bg-black/[0.06] hover:bg-black/[0.11] text-[#1D1D1F]'
                          }`}
                        >
                          {showPdfViewer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>

                  {showPdfViewer && isPdf && (
                    <iframe
                      src={message.file_url}
                      className="w-full h-[250px] sm:h-[400px] rounded-md border border-mono-300 mt-2 bg-white"
                    />
                  )}

                  {showPdfViewer && isTxt && (
                    <iframe
                      src={message.file_url}
                      className="w-full h-[150px] sm:h-[200px] rounded-md border border-mono-300 bg-white mt-2"
                    />
                  )}
                </div>
                </div>
              )}
            </div>
          )}

          {/* Text message with code blocks */}
          {message.message_type !== 'file' && (
            <div className="space-y-2">
              {contentParts.map((part, i) =>
                part.type === 'code' ? (
                  <div key={i} className="w-full my-1 rounded-lg overflow-hidden">
                    <CodeBlock code={part.content} language={part.language} />
                  </div>
                ) : (
                  <div key={i} className="relative max-w-full">
                    <div className={`px-3.5 sm:px-[16px] py-[6px] flex flex-col ${isOwn ? 'bg-[#A78BFA] text-[#14121B]' : 'bg-[#E9E9EB] text-[#1D1D1F]'}`}
                         style={{
                           fontFamily: 'var(--font-geist-sans), ui-sans-serif, system-ui, -apple-system, sans-serif',
                           fontWeight: 400,
                           lineHeight: '1.35',
                           letterSpacing: '-0.01em',
                           borderRadius: '24px',
                           /* No tail margins needed */
                         }}>
                      <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[15.5px] sm:text-[17px]">
                        {part.content}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Actions - always visible on touch, hover on desktop */}
        <div className={`opacity-60 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
          <Button
            size="sm"
            variant="ghost"
            onClick={onReply}
            className="h-7 w-7 p-0 text-mono-500 hover:text-mono-700 hover:bg-mono-200"
          >
            <Reply className="w-3.5 h-3.5" />
          </Button>


        </div>
      </div>

      {/* Time for own messages - hidden to match mockup */}
      {/*
      {isOwn && (
        <span className="text-[10px] text-mono-500 mt-1 mr-2">{time}</span>
      )}
      */}
    </div>
  );
};