import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Copy,
  Download,
  Share2,
  Printer,
  Loader2,
  RectangleHorizontal,
  RectangleVertical,
  Link2,
  Check,
} from "lucide-react";
import { type Poster } from "@/lib/posters";
import {
  generateTicketBlob,
  derivePosterAccent,
  type PosterAccent,
  type TicketOrientation,
  type TicketStyle,
} from "@/lib/ticket";
import { getPosterImageUrl, getPosterSeoImageUrl } from "@/lib/poster-images";
import {
  buildPosterShareUrl,
  posterShareText,
  xShareUrl,
  redditShareUrl,
  whatsappShareUrl,
  facebookShareUrl,
  pinterestShareUrl,
  copyLink,
  nativeShare,
  canNativeShare,
  openShareTarget,
} from "@/lib/share";
import { toast } from "sonner";
import { trackEvent } from "@/lib/events";
import { useCornerSmoothing } from "@/lib/smoothing";
import { play } from "cuelume";

interface Props {
  poster: Poster | null;
  onClose: () => void;
  /** Skip `body { overflow: hidden }` when a parent shell (e.g. lightbox) already locks scroll. */
  lockDocumentScroll?: boolean;
}

export function ShareModal({ poster, onClose, lockDocumentScroll = true }: Props) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [orientation, setOrientation] = useState<TicketOrientation>("landscape");
  const [style, setStyle] = useState<TicketStyle>("poster");
  // Poster-palette accent for the modal chrome; null keeps the neutral look.
  const [accent, setAccent] = useState<PosterAccent | null>(null);
  // Route the ticket through the same verified R2 resolver the gallery uses.
  // Legacy Firestore image fields can still point at the retired Vercel Blob
  // store, which would leave the ticket's poster plate empty; the resolver
  // returns the verified R2 image for mapped posters and the raw field
  // whenever it is already a working URL.
  const ticketPoster = useMemo(
    () => (poster ? { ...poster, image: getPosterImageUrl(poster, "gallery") } : null),
    [poster],
  );
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharing, setSharing] = useState(false);
  // Exit animation state
  const [visible, setVisible] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const ticketSmoothing = useCornerSmoothing<HTMLDivElement>(16, 60);

  // Dialog accessibility: focus trap, Escape to close, focus restoration and
  // body scroll lock while the modal is open.
  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    if (lockDocumentScroll) {
      document.body.style.overflow = "hidden";
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => !el.hasAttribute("disabled"));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", onKey);
    // Focus the panel so keyboard/screen-reader users start inside the dialog.
    requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));

    return () => {
      document.removeEventListener("keydown", onKey);
      if (lockDocumentScroll) {
        document.body.style.overflow = previousOverflow;
      }
      // `preventScroll` is mandatory: inside the lightbox the focus target lives
      // in the rounded drawer, which is anchored to the document origin. A
      // focus-triggered scroll (Safari scrolls to reveal the element) moves the
      // whole sheet out from under the Safari toolbar.
      if (lockDocumentScroll) {
        previousFocus?.focus({ preventScroll: true });
      } else {
        // Let Safari's toolbar finish expanding before refocusing inside the sheet.
        window.setTimeout(() => previousFocus?.focus({ preventScroll: true }), 320);
      }
    };
  }, [lockDocumentScroll]);

  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({
    transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
    transition: "transform 200ms cubic-bezier(0.23, 1, 0.32, 1)",
  });

  const [glareStyle, setGlareStyle] = useState<React.CSSProperties>({
    opacity: 0,
    background:
      "radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0) 80%)",
  });

  // Glare tint: the poster's accent hue while the Poster style is active,
  // plain white light otherwise.
  const glareBackground = useCallback(
    (x: number, y: number) =>
      accent
        ? `radial-gradient(circle at ${x}% ${y}%, hsla(${accent.hue}, 55%, 62%, 0.22) 0%, hsla(${accent.hue}, 55%, 62%, 0) 80%)`
        : `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0) 80%)`,
    [accent],
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const xc = x / rect.width - 0.5;
    const yc = 0.5 - y / rect.height;

    const maxRotate = 15;
    const rotateX = yc * maxRotate;
    const rotateY = xc * maxRotate;

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;

    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`,
      transition: "transform 0.05s ease-out",
    });

    setGlareStyle({
      opacity: 1,
      background: glareBackground(glareX, glareY),
    });
  };

  const handleMouseLeave = () => {
    setTiltStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
      transition: "transform 200ms cubic-bezier(0.23, 1, 0.32, 1)",
    });
    setGlareStyle({
      opacity: 0,
      background: glareBackground(50, 50),
    });
  };

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (!isTouch) return;

    let initialBeta: number | null = null;
    let initialGamma: number | null = null;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const { beta, gamma } = e;
      if (beta === null || gamma === null) return;

      if (initialBeta === null) initialBeta = beta;
      if (initialGamma === null) initialGamma = gamma;

      const maxTilt = 15;
      const deltaBeta = Math.min(Math.max(beta - initialBeta, -maxTilt), maxTilt);
      const deltaGamma = Math.min(Math.max(gamma - initialGamma, -maxTilt), maxTilt);

      const rotateX = deltaBeta;
      const rotateY = -deltaGamma;

      const lightX = 50 + (deltaGamma / maxTilt) * 50;
      const lightY = 50 + (deltaBeta / maxTilt) * 50;

      setTiltStyle({
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`,
        transition: "transform 0.1s ease-out",
      });
      setGlareStyle({
        opacity: 0.8,
        background: glareBackground(lightX, lightY),
      });
    };

    const enableGyro = () => {
      const reqPermission = (
        DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
      ).requestPermission;
      if (typeof reqPermission === "function") {
        reqPermission()
          .then((state: string) => {
            if (state === "granted") {
              window.addEventListener("deviceorientation", handleOrientation);
            }
          })
          .catch(console.error);
      } else {
        window.addEventListener("deviceorientation", handleOrientation);
      }
      window.removeEventListener("touchstart", enableGyro);
    };

    window.addEventListener("touchstart", enableGyro);

    return () => {
      window.removeEventListener("deviceorientation", handleOrientation);
      window.removeEventListener("touchstart", enableGyro);
    };
  }, [glareBackground]);

  useEffect(() => {
    if (poster) {
      requestAnimationFrame(() => setVisible(true));
    }
  }, [!!poster]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  useEffect(() => {
    if (!ticketPoster) return;

    setLoading(true);
    setBlob(null);
    setImageUrl("");

    let active = true;

    generateTicketBlob(ticketPoster, orientation, style)
      .then((b) => {
        if (!active) return;
        setBlob(b);
        setImageUrl(URL.createObjectURL(b));
        setLoading(false);
        play("sparkle");
      })
      .catch((err) => {
        console.error(err);
        if (active) {
          toast.error("Failed to generate ticket");
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ticketPoster, orientation, style]);

  // Sync the modal chrome with the poster palette while the Poster style is
  // selected; fixed-palette styles keep the neutral chrome.
  useEffect(() => {
    if (!ticketPoster) return;
    if (style !== "poster") {
      setAccent(null);
      return;
    }
    let active = true;
    derivePosterAccent(ticketPoster)
      .then((a) => {
        if (active) setAccent(a);
      })
      .catch((err) => {
        console.error(err);
        if (active) setAccent(null);
      });
    return () => {
      active = false;
    };
  }, [ticketPoster, style]);

  // Clean up object URL when modal is closed
  useEffect(() => {
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl]);

  if (!poster) return null;

  const recordShare = (medium: string) => trackEvent("share", { medium, surface: "poster" });

  const handleDownload = () => {
    if (!imageUrl) return;
    recordShare("ticket_download");
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `${poster.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${style}-ticket.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success("Ticket downloaded successfully");
  };

  const handlePrint = () => {
    if (!imageUrl) return;
    const printWindow = window.open("");
    if (!printWindow) {
      toast.error("Popup blocked. Please allow popups to print.");
      return;
    }
    // The ticket window never needs to reach back into the app, so drop the
    // opener reference. The handle above still works because the document is
    // same-origin.
    printWindow.opener = null;

    // Build the document with DOM APIs. poster.title is catalogue data: it is
    // assigned as text (doc.title / alt), never interpolated into an HTML
    // string, so markup in a title cannot become an element or a script.
    const doc = printWindow.document;
    doc.title = `Print CinePrint Ticket - ${poster.title}`;

    const style = doc.createElement("style");
    style.textContent = `
      body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background-color: #000000; }
      img { max-width: 100%; max-height: 100%; object-fit: contain; }
      @media print {
        body { background-color: #ffffff; }
        img { max-width: 100%; max-height: 100%; }
      }
    `;

    const img = doc.createElement("img");
    img.alt = poster.title;
    img.addEventListener("load", () => {
      printWindow.print();
      printWindow.close();
    });
    img.src = imageUrl;

    doc.head.appendChild(style);
    doc.body.appendChild(img);
  };

  const handleCopy = async () => {
    if (!blob) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": blob,
        }),
      ]);
      setCopied(true);
      toast.success("Ticket image copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error(err);
      toast.error("Clipboard copy blocked. Try downloading instead.");
    }
  };

  const handleShare = async () => {
    if (!blob) return;
    recordShare("ticket");
    setSharing(true);
    try {
      const shareUrl = buildPosterShareUrl(poster.id, "ticket");
      const file = new File([blob], "ticket.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${poster.title} — CinePrint Ticket`,
          text: `${posterShareText(poster.title, poster.artist)} ${shareUrl}`,
        });
      } else {
        // Fallback: canonical share URL with UTM so ticket shares convert.
        const ok = await copyLink(shareUrl);
        toast.success(
          ok ? "Link copied! Share API not supported on this device." : "Could not copy link",
        );
      }
    } catch (err) {
      // User cancelled or share failed
      if ((err as Error).name !== "AbortError") {
        toast.error("Could not share ticket");
      }
    } finally {
      setSharing(false);
    }
  };

  const shareUrl = poster ? buildPosterShareUrl(poster.id, "poster") : "";
  const shareText = poster ? posterShareText(poster.title, poster.artist) : "";
  const seoImage = poster ? getPosterSeoImageUrl(poster) : "";

  const handleCopyShareLink = async () => {
    const ok = await copyLink(shareUrl);
    if (ok) {
      recordShare("link_copy");
      setCopiedLink(true);
      toast.success("Link copied — share it anywhere!");
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      toast.error("Could not copy link");
    }
  };

  const handleNativeShareLink = async () => {
    recordShare("native");
    const ok = await nativeShare({
      title: poster ? `${poster.title} — CinePrint` : "CinePrint",
      text: shareText,
      url: shareUrl,
    });
    if (!ok) handleCopyShareLink();
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/80 px-4 py-4 backdrop-blur-sm transition-opacity duration-200 ease-[var(--ease-out)] sm:py-8"
      style={{ opacity: visible ? 1 : 0, pointerEvents: visible ? "auto" : "none" }}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-ticket-title"
        tabIndex={-1}
        className="relative my-auto flex max-h-[calc(100vh-2rem)] max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#202020] p-6 shadow-2xl outline-none sm:max-h-[calc(100vh-4rem)] sm:max-h-[calc(100dvh-4rem)]"
      >
        <button
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-white/5 text-[#F5F5F5] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/10 active:scale-90"
        >
          <X size={16} />
        </button>

        <h3
          id="share-ticket-title"
          className="mb-3 text-lg font-semibold text-[#F5F5F5] font-heading"
        >
          Share this poster
        </h3>

        {/* Viral link share — canonical URL with UTM. Compact single-scroll
            row: URL + copy stay fixed, networks scroll horizontally so the
            section costs one row instead of two. */}
        <div className="mb-5 rounded-xl border border-white/10 bg-black/40 p-2.5">
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
              <Link2 size={14} className="shrink-0 text-white/55" />
              <span className="truncate font-mono text-xs text-white/70">{shareUrl}</span>
            </div>
            <button
              onClick={handleCopyShareLink}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/15 active:scale-95"
            >
              {copiedLink ? <Check size={14} /> : <Copy size={14} />}
              {copiedLink ? "Copied!" : "Copy link"}
            </button>
          </div>
          <div className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5 [mask-image:linear-gradient(to_right,black_0,black_calc(100%_-_28px),transparent)]">
            {canNativeShare() && (
              <button
                onClick={handleNativeShareLink}
                className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#FF6B6B] px-3 text-[11px] font-semibold text-[#121212] transition hover:bg-[#FF8585] active:scale-95"
              >
                <Share2 size={14} />
                Share…
              </button>
            )}
            <button
              onClick={() => {
                recordShare("x");
                openShareTarget(xShareUrl(shareUrl, shareText));
              }}
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 px-3 text-[11px] font-medium text-white transition hover:bg-white/10 active:scale-95"
              aria-label="Share on X"
            >
              𝕏 Post
            </button>
            <button
              onClick={() => {
                recordShare("reddit");
                openShareTarget(redditShareUrl(shareUrl, shareText));
              }}
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 px-3 text-[11px] font-medium text-white transition hover:bg-white/10 active:scale-95"
              aria-label="Share on Reddit"
            >
              Reddit
            </button>
            <button
              onClick={() => {
                recordShare("whatsapp");
                openShareTarget(whatsappShareUrl(shareUrl, shareText));
              }}
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 px-3 text-[11px] font-medium text-white transition hover:bg-white/10 active:scale-95"
              aria-label="Share on WhatsApp"
            >
              WhatsApp
            </button>
            <button
              onClick={() => {
                recordShare("facebook");
                openShareTarget(facebookShareUrl(shareUrl));
              }}
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 px-3 text-[11px] font-medium text-white transition hover:bg-white/10 active:scale-95"
              aria-label="Share on Facebook"
            >
              Facebook
            </button>
            {seoImage && (
              <button
                onClick={() => {
                  recordShare("pinterest");
                  openShareTarget(pinterestShareUrl(shareUrl, seoImage, shareText));
                }}
                className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-[#E60023]/40 bg-[#E60023]/15 px-3 text-[11px] font-medium text-white transition hover:bg-[#E60023]/25 active:scale-95"
                aria-label="Save to Pinterest"
              >
                Pinterest
              </button>
            )}
          </div>
        </div>

        <h4 className="mb-1 text-sm font-semibold text-white/85">Poster ticket</h4>
        <p className="mb-3 text-xs text-white/55">
          Save or share this ticket of {poster.title} — downloads carry cineprint.click watermark.
        </p>

        {/* Ticket Container — overflow-hidden is the invariant: the tilt
            transform makes the preview a stacking context that would otherwise
            paint over siblings when the preview exceeds this box. */}
        <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-xl border border-white/5 bg-black/40 p-4 pt-16">
          {accent && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl"
              style={{
                background: `radial-gradient(ellipse 60% 55% at 50% 45%, hsla(${accent.hue}, 55%, 62%, 0.13) 0%, hsla(${accent.hue}, 55%, 62%, 0) 70%)`,
              }}
            />
          )}
          <div
            role="group"
            aria-label="Ticket style"
            className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-black/60 p-1 backdrop-blur-sm"
          >
            {(
              [
                // The poster-palette pass is the only offered style for now.
                // The legacy cream stub and the brass Midnight pass are one
                // uncomment away; their rendering code in ticket.ts is intact.
                // { mode: "vintage", label: "Vintage" },
                // { mode: "midnight", label: "Midnight" },
                { mode: "poster", label: "Poster" },
              ] as const
            ).map(({ mode, label }) => {
              const active = style === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setStyle(mode)}
                  aria-pressed={active}
                  aria-label={`${label} ticket style`}
                  title={`${label} ticket style`}
                  className={`inline-flex h-9 items-center justify-center rounded-full px-3 text-xs font-medium transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] active:scale-95 ${
                    active
                      ? "text-[#2b261d]"
                      : "text-white/55 hoverable:hover:bg-white/5 hoverable:hover:text-white"
                  }`}
                  style={active ? { backgroundColor: accent?.color ?? "#F5EAD4" } : undefined}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div
            role="group"
            aria-label="Ticket orientation"
            className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-black/60 p-1 backdrop-blur-sm"
          >
            {(
              [
                { mode: "landscape", label: "Landscape", Icon: RectangleHorizontal },
                { mode: "portrait", label: "Portrait", Icon: RectangleVertical },
              ] as const
            ).map(({ mode, label, Icon }) => {
              const active = orientation === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setOrientation(mode)}
                  aria-pressed={active}
                  aria-label={`${label} orientation`}
                  title={`${label} orientation`}
                  className={`inline-flex h-9 min-w-9 items-center justify-center gap-2 rounded-full px-2 text-xs font-medium transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] active:scale-95 sm:px-3 ${
                    active
                      ? "bg-[#F5EAD4] text-[#2b261d]"
                      : "text-white/55 hoverable:hover:bg-white/5 hoverable:hover:text-white"
                  }`}
                >
                  <Icon size={16} strokeWidth={2} aria-hidden />
                  {/* Icon-only on mobile; icon + text from small breakpoints up */}
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="flex flex-col items-center gap-2 text-white/60">
              <Loader2 className="animate-spin" size={24} />
              <span className="text-xs">Printing Ticket...</span>
            </div>
          ) : imageUrl ? (
            <div
              ref={ticketSmoothing.ref}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{ ...tiltStyle, ...ticketSmoothing.style }}
              // w-fit keeps the border/shadow hugging narrow (portrait) tickets;
              // max-w-[92%] breaks the w-fit ↔ img max-w-full circularity by
              // clamping the wrapper to the flex container (definite width), so
              // the image's max-w-full below resolves against a real bound —
              // and leaves breathing room around wide (landscape) tickets.
              // overflow-hidden zeroes the automatic flex minimum, letting the
              // wrapper actually shrink for wide (landscape) tickets.
              className="relative w-fit max-w-[92%] mx-auto overflow-hidden shadow-lg border border-white/12 group cursor-pointer select-none"
            >
              <img
                src={imageUrl}
                alt={
                  style === "vintage"
                    ? "Retro Ticket Preview"
                    : style === "midnight"
                      ? "Midnight Premiere ticket preview"
                      : "Poster-palette ticket preview"
                }
                // Sized to fit a two-section dialog (link share + ticket):
                // landscape tickets are width-governed by the wrapper cap,
                // portrait tickets are narrow so they get a taller height cap
                // for legibility without crowding. Full resolution is preserved
                // in the downloaded/copied blob.
                className={`pointer-events-none h-auto w-auto max-w-full object-contain ${
                  orientation === "portrait"
                    ? "max-h-[340px] sm:max-h-[440px]"
                    : "max-h-[320px] sm:max-h-[400px]"
                }`}
              />
              {/* Dynamic light reflection glare overlay */}
              <div
                style={glareStyle}
                className="absolute inset-0 pointer-events-none transition-opacity duration-200 ease-[var(--ease-out)]"
              />
            </div>
          ) : (
            <div className="text-sm text-white/55">Failed to render ticket preview.</div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end sm:gap-2">
          <button
            onClick={handleCopy}
            disabled={loading || !blob}
            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3 py-2 text-[13px] font-medium text-[#F5F5F5] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/10 active:scale-95 disabled:opacity-50 sm:gap-2 sm:px-4 sm:text-sm ${
              copied ? "scale-110" : "scale-100"
            }`}
          >
            <Copy size={16} />
            {copied ? "Copied!" : "Copy Image"}
          </button>
          <button
            onClick={handleDownload}
            disabled={loading || !imageUrl}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3 py-2 text-[13px] font-medium text-[#F5F5F5] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/10 active:scale-95 disabled:opacity-50 sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Download size={16} />
            Download
          </button>
          <button
            onClick={handlePrint}
            disabled={loading || !imageUrl}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3 py-2 text-[13px] font-medium text-[#F5F5F5] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/10 active:scale-95 disabled:opacity-50 sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Printer size={16} />
            Print Ticket
          </button>
          <button
            onClick={handleShare}
            disabled={loading || !blob || sharing}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#FF6B6B] px-3 py-2 text-[13px] font-medium text-[#121212] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-95 disabled:opacity-50 sm:gap-2 sm:px-5 sm:text-sm"
          >
            {sharing ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                Sharing...
              </>
            ) : (
              <>
                <Share2 size={16} />
                Share Ticket
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
