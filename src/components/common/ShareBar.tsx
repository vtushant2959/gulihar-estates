import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { trackEvent } from '../../lib/analytics';
import { buildSocialShareUrls } from '../../utils/shareLinks';

interface ShareBarProps {
  path: string;
  title: string;
  label?: string;
}

export function ShareBar({ path, title, label = 'Share' }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const urls = buildSocialShareUrls(path, title);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urls.canonicalUrl);
        setCopied(true);
        trackEvent('content_shared', { channel: 'copy_link', path });
        window.setTimeout(() => setCopied(false), 2400);
      }
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: `${title} | Gulihar Estates`,
        url: urls.canonicalUrl,
      });
      trackEvent('content_shared', { channel: 'web_share', path });
    } catch {
      // User dismissed native share sheet
    }
  };

  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      aria-label="Share this page"
      className="flex flex-wrap items-center gap-2 text-xs text-[#5A5952]"
    >
      <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#7A7870]">
        {label}
      </span>

      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex min-h-9 items-center gap-1.5 border border-[#171917]/18 bg-white px-3 py-1.5 text-xs font-medium text-[#171917] transition-colors hover:border-[#B79A69]"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Link Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
            <span>Copy Link</span>
          </>
        )}
      </button>

      <a
        href={urls.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('content_shared', { channel: 'whatsapp', path })}
        className="inline-flex min-h-9 items-center border border-[#171917]/18 bg-white px-3 py-1.5 text-xs font-medium text-[#171917] transition-colors hover:border-[#B79A69]"
      >
        WhatsApp
      </a>

      <a
        href={urls.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('content_shared', { channel: 'linkedin', path })}
        className="inline-flex min-h-9 items-center border border-[#171917]/18 bg-white px-3 py-1.5 text-xs font-medium text-[#171917] transition-colors hover:border-[#B79A69]"
      >
        LinkedIn
      </a>

      <a
        href={urls.twitter}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('content_shared', { channel: 'x', path })}
        className="inline-flex min-h-9 items-center border border-[#171917]/18 bg-white px-3 py-1.5 text-xs font-medium text-[#171917] transition-colors hover:border-[#B79A69]"
      >
        X
      </a>

      {supportsNativeShare && (
        <button
          type="button"
          onClick={() => void handleNativeShare()}
          className="inline-flex min-h-9 items-center gap-1.5 border border-[#171917]/18 bg-white px-3 py-1.5 text-xs font-medium text-[#171917] transition-colors hover:border-[#B79A69]"
        >
          <Share2 className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
          <span>More</span>
        </button>
      )}
    </div>
  );
}
