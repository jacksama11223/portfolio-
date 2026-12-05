import { ExternalLink, Globe } from 'lucide-react';
import { type RefObject } from 'react';

interface LiveSandboxProps {
  sandboxKey: string;
  liveUrl?: string;
  scrollRef?: RefObject<HTMLDivElement | null>;
  onScroll?: () => void;
  iframeHint?: string;
  hideToolbar?: boolean;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function LiveSandboxFrame({
  liveUrl,
  scrollRef,
  onScroll,
  iframeHint,
  hideToolbar = false,
}: LiveSandboxProps) {
  if (isSafeHttpUrl(liveUrl)) {
    return (
      <div className="relative flex h-full w-full flex-col bg-white">
        {!hideToolbar && (
          <div className="flex items-center justify-between border-b border-[#0A2540]/12 bg-[#ECF6FD] px-4 py-2.5 text-sm text-[#335470]">
            <span className="truncate font-mono-tech font-medium text-[#0A2540]">{liveUrl}</span>
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open</span>
            </a>
          </div>
        )}
        <iframe
          src={liveUrl}
          title="Live Web Preview"
          loading="lazy"
          allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write"
          className="h-full w-full flex-1 border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock"
          referrerPolicy="no-referrer"
        />
        {iframeHint && !hideToolbar && (
          <div className="border-t border-[#0A2540]/10 bg-[#F4FAFF] px-4 py-2 text-xs text-[#335470]">
            {iframeHint}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className="flex h-full w-full flex-col items-center justify-center bg-[#F4FAFF] p-8 text-center text-[#0A2540]"
    >
      <div className="max-w-md space-y-3 rounded-2xl border border-[#0A2540]/12 bg-white p-6 shadow-sm">
        <Globe className="mx-auto h-8 w-8 text-[#0284C7]" />
        <h4 className="font-display text-lg font-bold">Chưa có URL Live Website</h4>
        <p className="text-sm text-[#335470]">
          Mục này chỉ hiển thị các website thật đang hoạt động. Vui lòng nhập đường dẫn https:// hợp
          lệ để tải trực tiếp.
        </p>
      </div>
    </div>
  );
}
