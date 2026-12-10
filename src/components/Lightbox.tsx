import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Heart,
  Share2,
  ExternalLink,
  Download,
  Loader2,
  FolderPlus,
  MoreHorizontal,
} from "lucide-react";
import { type Poster, slugifyArtist, isKnownArtistName } from "@/lib/posters";
import { useSaved } from "@/lib/saved";
import {
  RoundedDrawer,
  RoundedDrawerClose,
  RoundedDrawerContent,
  RoundedDrawerHeader,
  RoundedDrawerProvider,
  RoundedDrawerTitle,
  RoundedDrawerTrigger,
} from "rounded-drawer";
import { detectEnvironment, type IPhoneEnvironment } from "iphone-geometry";
import { Link } from "@tanstack/react-router";
import { ShareModal } from "./ShareModal";
import { AddToCollectionModal } from "./AddToCollectionModal";
import { PosterImage } from "./PosterImage";
import {
  getPosterDownloadSources,
  getPosterImageCandidates,
  getPosterImageUrl,
} from "@/lib/poster-images";
import { posterDownloadHref } from "@/lib/download-image";
import {
  INITIAL_IMAGE_LOAD_STATE,
  imageStatusForKey,
  statusFromImage,
  withImageStatus,
  type ImageLoadState,
} from "@/lib/image-load-state";
import { play } from "cuelume";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const triggerHaptic = () => {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    try {
      navigator.vibrate(12);
    } catch {}
  }
};

const ImdbIcon = ({ className }: { className?: string }) => (
  <svg
    role="img"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M22.3781 0H1.6218C.7411.0583.0587.7437.0018 1.5953l-.001 20.783c.0585.8761.7125 1.543 1.5559 1.6191A.337.337 0 0 0 1.6016 24h20.7971a.4579.4579 0 0 0 .0437-.002c.8727-.0768 1.5568-.8271 1.5568-1.7085V1.7098c0-.8914-.696-1.6416-1.584-1.7078A.3294.3294 0 0 0 22.3781 0zm0 .496a1.2144 1.2144 0 0 1 1.1252 1.2139v20.5797c0 .6377-.4875 1.1602-1.1045 1.2145H1.6016c-.5967-.0543-1.0645-.5297-1.1053-1.1258V1.6284C.5371 1.0185 1.0184.5364 1.6217.496h20.7564zM4.7954 8.2603v7.3636H2.8899V8.2603h1.9055zm6.5367 0v7.3636H9.6707v-4.9704l-.6711 4.9704H7.813l-.6986-4.8618-.0066 4.8618h-1.668V8.2603h2.468c.0748.4476.1492.9694.2307 1.5734l.2712 1.8713.4407-3.4447h2.4817zm2.9772 1.3289c.0742.0404.122.108.1417.2034.0279.0953.0345.3118.0345.6442v2.8548c0 .4881-.0345.7867-.0955.8954-.0609.1152-.2304.1695-.5018.1695V9.5211c.204 0 .3457.0205.4211.0681zm-.0211 6.0347c.4543 0 .8006-.0265 1.0245-.0742.2304-.0477.4204-.1357.5694-.2648.1556-.1218.2642-.298.3251-.5219.0611-.2238.1021-.6648.1021-1.3224v-2.5832c0-.6986-.0271-1.1668-.0742-1.4039-.041-.237-.1431-.4543-.3126-.6437-.1695-.1973-.4198-.3324-.7456-.421-.3191-.0808-.8542-.1285-1.7694-.1285h-1.4244v7.3636h2.3051zm5.14-1.7827c0 .3523-.0199.5762-.0544.6708-.033.0947-.1894.1424-.3046.1424-.1086 0-.19-.0477-.2238-.1351-.041-.0887-.0609-.2986-.0609-.6238v-1.9469c0-.3324.0199-.5423.0543-.6237.0338-.0808.1086-.122.2171-.122.1153 0 .2709.0412.3114.1425.041.0947.0609.2986.0609.6032v1.8926zm-2.4747-5.5809v7.3636h1.7157l.1152-.4675c.1556.1894.3251.3324.5152.4271.1828.0881.4608.1357.678.1357.3047 0 .5629-.0748.7802-.237.2165-.1562.3589-.3462.4198-.5628.0543-.2173.0887-.543.0887-.9841v-2.0675c0-.4409-.0139-.7324-.0344-.8681-.0199-.1357-.0742-.2781-.1695-.4204-.1021-.1425-.2437-.251-.4272-.3325-.1834-.0742-.3999-.1152-.6576-.1152-.2172 0-.4952.0477-.6846.1285-.1835.0887-.353.2238-.5086.4007V8.2603h-1.8309z" />
  </svg>
);

const TmdbIcon = ({ className }: { className?: string }) => (
  <svg
    role="img"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M6.62 12a2.291 2.291 0 0 1 2.292-2.295h-.013A2.291 2.291 0 0 1 11.189 12a2.291 2.291 0 0 1-2.29 2.291h.013A2.291 2.291 0 0 1 6.62 12zm10.72-4.062h4.266a2.291 2.291 0 0 0 2.29-2.291 2.291 2.291 0 0 0-2.29-2.296H17.34a2.291 2.291 0 0 0-2.291 2.296 2.291 2.291 0 0 0 2.29 2.29zM2.688 20.645h8.285a2.291 2.291 0 0 0 2.291-2.292 2.291 2.291 0 0 0-2.29-2.295H2.687a2.291 2.291 0 0 0-2.291 2.295 2.291 2.291 0 0 0 2.29 2.292zm10.881-6.354h.81l1.894-4.586H15.19l-1.154 3.008h-.013l-1.135-3.008h-1.154zm4.208 0h1.011V9.705h-1.011zm2.878 0h3.235v-.93h-2.223v-.933h1.99v-.934h-1.99v-.855h2.107v-.934h-3.112zM1.31 7.941h1.01V4.247h1.31v-.895H0v.895h1.31zm3.747 0h1.011V5.959h1.958v1.984h1.011v-4.59h-1.01v1.711H6.061V3.351H5.057zm5.348 0h3.242v-.933H11.41v-.934h1.99v-.933h-1.99v-.856h2.107v-.934h-3.112zM.162 14.296h1.005v-3.52h.013l1.167 3.52h.765l1.206-3.52h.013v3.52h1.011v-4.59H3.82L2.755 12.7h-.013L1.686 9.705H.156zm14.534 6.353h1.641a3.188 3.188 0 0 0 .98-.149 2.531 2.531 0 0 0 .824-.437 2.123 2.123 0 0 0 .567-.713 2.193 2.193 0 0 0 .223-.983 2.399 2.399 0 0 0-.218-1.07 1.958 1.958 0 0 0-.586-.716 2.405 2.405 0 0 0-.873-.392 4.349 4.349 0 0 0-1.046-.13h-1.519zm1.013-3.656h.596a2.26 2.26 0 0 1 .606.08 1.514 1.514 0 0 1 .503.244 1.167 1.167 0 0 1 .34.412 1.28 1.28 0 0 1 .13.587 1.546 1.546 0 0 1-.13.658 1.127 1.127 0 0 1-.347.433 1.41 1.41 0 0 1-.518.238 2.797 2.797 0 0 1-.649.07h-.538zm4.686 3.656h1.88a2.997 2.997 0 0 0 .613-.064 1.735 1.735 0 0 0 .554-.214 1.221 1.221 0 0 0 .402-.39 1.105 1.105 0 0 0 .155-.606 1.188 1.188 0 0 0-.071-.415 1.01 1.01 0 0 0-.204-.34 1.087 1.087 0 0 0-.317-.24 1.297 1.297 0 0 0-.413-.13v-.012a1.203 1.203 0 0 0 .575-.366.962.962 0 0 0 .216-.648 1.081 1.081 0 0 0-.149-.603 1.022 1.022 0 0 0-.389-.354 1.673 1.673 0 0 0-.54-.169 4.463 4.463 0 0 0-.6-.041h-1.712zm1.011-3.734h.687a1.4 1.4 0 0 1 .24.022.748.748 0 0 1 .22.075.432.432 0 0 1 .16.147.418.418 0 0 1 .061.236.47.47 0 0 1-.055.233.433.433 0 0 1-.146.156.62.62 0 0 1-.204.084 1.058 1.058 0 0 1-.23.026h-.745zm0 1.835h.765a1.96 1.96 0 0 1 .266.02 1.015 1.015 0 0 1 .26.07.519.519 0 0 1 .204.152.406.406 0 0 1 .08.26.481.481 0 0 1-.06.253.519.519 0 0 1-.16.168.62.62 0 0 1-.217.09 1.155 1.155 0 0 1-.237.027H21.4z" />
  </svg>
);

const FilmReelIcon = ({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) => (
  <svg
    viewBox="0 0 100 100"
    className={className}
    style={style}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
  >
    {/* Outer Rim */}
    <circle cx="50" cy="50" r="44" strokeWidth="6" />

    {/* Inner Track */}
    <circle cx="50" cy="50" r="34" strokeWidth="2" strokeDasharray="6 6" className="opacity-40" />

    {/* Center Hub */}
    <circle cx="50" cy="50" r="14" strokeWidth="5" />
    <circle cx="50" cy="50" r="4" fill="currentColor" />

    {/* Spokes */}
    <line x1="50" y1="14" x2="50" y2="36" strokeWidth="5" />
    <line x1="50" y1="64" x2="50" y2="86" strokeWidth="5" />
    <line x1="14" y1="50" x2="36" y2="50" strokeWidth="5" />
    <line x1="64" y1="50" x2="86" y2="50" strokeWidth="5" />

    {/* Diagonal Spokes */}
    <line x1="24.5" y1="24.5" x2="40" y2="40" strokeWidth="5" />
    <line x1="60" y1="60" x2="75.5" y2="75.5" strokeWidth="5" />
    <line x1="24.5" y1="75.5" x2="40" y2="60" strokeWidth="5" />
    <line x1="60" y1="40" x2="75.5" y2="24.5" strokeWidth="5" />
  </svg>
);

interface Props {
  poster: Poster | null;
  posters?: Poster[];
  onNavigate?: (p: Poster) => void;
  onClose: () => void;
}

export function Lightbox({ poster, posters = [], onNavigate, onClose }: Props) {
  const { isSaved, toggle } = useSaved();
  const [collectionOpen, setCollectionOpen] = useState(false);
  const downloadSources = useMemo(() => (poster ? getPosterDownloadSources(poster) : []), [poster]);

  const [zoom, setZoom] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [imageState, setImageState] = useState<ImageLoadState>(INITIAL_IMAGE_LOAD_STATE);
  const imageCleanupRef = useRef<(() => void) | null>(null);
  // Exit animation state — keeps component mounted while fading out
  const [visible, setVisible] = useState(false);

  // Mobile bottom sheet state & touch swipe tracking
  const [showDetails, setShowDetails] = useState(false);
  const [drawerEnvironment, setDrawerEnvironment] = useState<IPhoneEnvironment | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const peekSwipeStartYRef = useRef<number | null>(null);
  // A swipe that opens the sheet still ends in a synthesized click on iOS.
  // The click's target is the common ancestor of the peek and the portaled
  // sheet (body), which Base UI treats as an outside press and closes the
  // sheet instantly. Swallow the first click in this window instead.
  const suppressClickUntilRef = useRef(0);
  const swipeOpenedRef = useRef(false);
  const suppressClickAfterSwipe = () => {
    suppressClickUntilRef.current = Date.now() + 350;
  };
  const finishSwipe = (event?: React.TouchEvent) => {
    if (!swipeOpenedRef.current) return;
    swipeOpenedRef.current = false;
    suppressClickAfterSwipe();
    event?.preventDefault();
  };

  useEffect(() => {
    const guard = (event: MouseEvent) => {
      if (Date.now() >= suppressClickUntilRef.current) return;
      suppressClickUntilRef.current = 0;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const currentY = e.touches[0].clientY;
    const deltaY = touchStartYRef.current - currentY;

    if (deltaY > 50 && !showDetails) {
      setShowDetails(true);
      triggerHaptic();
      touchStartYRef.current = null;
    } else if (deltaY < -50 && showDetails) {
      setShowDetails(false);
      triggerHaptic();
      touchStartYRef.current = null;
    }
  };

  const handleTouchEnd = (event?: React.TouchEvent) => {
    finishSwipe(event);
    touchStartYRef.current = null;
  };

  const handlePosterTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handlePosterTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const currentY = e.touches[0].clientY;
    const deltaY = touchStartYRef.current - currentY;

    if (deltaY > 50) {
      swipeOpenedRef.current = true;
      suppressClickAfterSwipe();
      setShowDetails(true);
      triggerHaptic();
      touchStartYRef.current = null;
    } else if (deltaY < -50) {
      handleClose();
      triggerHaptic();
      touchStartYRef.current = null;
    }
  };

  // Track whether last nav was via keyboard to skip slide animation
  const keyboardNavRef = useRef(false);
  const currentIndex = poster ? posters.findIndex((p) => p.id === poster.id) : -1;
  const prevPoster = currentIndex > 0 ? posters[currentIndex - 1] : null;
  const nextPoster = currentIndex < posters.length - 1 ? posters[currentIndex + 1] : null;
  const artistSocials = poster
    ? poster.artists && poster.artists.length > 0
      ? (poster.artists.map((art) => art.url).filter(Boolean) as string[])
      : poster.artistUrl
        ? [poster.artistUrl]
        : []
    : [];

  const imagePurpose = zoom ? "original" : "detail";
  const imageUrl = poster ? getPosterImageUrl(poster, imagePurpose) : null;
  const imageCandidates = poster ? getPosterImageCandidates(poster, imagePurpose) : [];
  const finalCandidate = imageCandidates[imageCandidates.length - 1] ?? null;
  const imageKey = poster && imageUrl ? `${poster.id}:${imageUrl}` : null;
  const imageStatus = imageStatusForKey(imageState, imageKey);

  const markImage = (status: "loaded" | "error") => {
    if (imageKey) setImageState(withImageStatus(imageKey, status));
  };

  // Attach native listeners at the moment the image node is committed. This
  // catches images that completed before React's synthetic onLoad/onError
  // handlers were attached, and also checks the current complete state.
  const setImageRef = useCallback(
    (image: HTMLImageElement | null) => {
      imageCleanupRef.current?.();
      imageCleanupRef.current = null;

      if (!image || !imageKey) return;

      const resolve = () => {
        const status = statusFromImage(image);
        if (status === "loading") return;

        const currentSrc = image.currentSrc || image.src;
        // PosterImage advances through the finite candidate list. Only a
        // failure of the final candidate is terminal here.
        if (status === "error" && finalCandidate && currentSrc !== finalCandidate) {
          return;
        }

        setImageState(withImageStatus(imageKey, status));
      };

      resolve();
      image.addEventListener("load", resolve);
      image.addEventListener("error", resolve);
      imageCleanupRef.current = () => {
        image.removeEventListener("load", resolve);
        image.removeEventListener("error", resolve);
      };
    },
    [imageKey, finalCandidate],
  );

  useEffect(() => {
    if (!imageKey) {
      setImageState(INITIAL_IMAGE_LOAD_STATE);
    }
  }, [imageKey]);

  useEffect(
    () => () => {
      imageCleanupRef.current?.();
      imageCleanupRef.current = null;
    },
    [],
  );

  // Fade-in when poster becomes available
  useEffect(() => {
    if (poster) {
      // Defer one frame to allow CSS transition to play
      requestAnimationFrame(() => setVisible(true));
    }
  }, [!!poster]);

  // Keyboard events
  useEffect(() => {
    if (!poster) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setVisible(false);
        onClose();
      } else if (e.key === "ArrowLeft" && prevPoster && onNavigate) {
        keyboardNavRef.current = true;
        onNavigate(prevPoster);
      } else if (e.key === "ArrowRight" && nextPoster && onNavigate) {
        keyboardNavRef.current = true;
        onNavigate(nextPoster);
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    const mobile = window.matchMedia("(max-width: 767px)");
    // Overflow hidden clips painting into Safari’s overlay toolbar band.
    if (!mobile.matches) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [poster, prevPoster, nextPoster, onNavigate]);

  // Safari’s floating chrome samples html/body and theme-color, not position:fixed
  // layers that stop at 100svh. Keep those fills on the sheet colour while open.
  useEffect(() => {
    if (!poster || !visible) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    if (!mobile.matches) return;
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    const previousTheme = meta?.getAttribute("content") ?? "#000000";
    root.classList.add("lightbox-open");
    meta?.setAttribute("content", "#1c1c1c");
    return () => {
      root.classList.remove("lightbox-open");
      meta?.setAttribute("content", previousTheme);
    };
  }, [poster, visible]);

  // iphone-geometry expects an unscrolled document origin (see rounded-drawer README).
  useEffect(() => {
    if (!poster || !visible) return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    window.scrollTo(0, 0);
    const refresh = () => setDrawerEnvironment(detectEnvironment());
    refresh();
    window.visualViewport?.addEventListener("resize", refresh);
    return () => window.visualViewport?.removeEventListener("resize", refresh);
  }, [poster, visible, showDetails]);

  // Reset transient state on poster change
  const prevPosterIdRef = useRef<string | null>(null);
  useEffect(() => {
    setZoom(false);
    setCopied(false);
    setShowDetails(false);

    if (poster) {
      if (prevPosterIdRef.current && prevPosterIdRef.current !== poster.id) {
        play("bloom");
      }
      prevPosterIdRef.current = poster.id;
    } else {
      prevPosterIdRef.current = null;
    }

    // Reset keyboard flag after each navigation
    keyboardNavRef.current = false;
  }, [poster]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  if (!poster) return null;

  const saved = isSaved(poster.id);

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const data = {
      title: `${poster.title} — CinePrint`,
      text: `${poster.title} by ${poster.artist} on CinePrint!`,
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {
        /* fall through */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  const actionButtons = (
            <div className="grid w-full grid-cols-2 gap-2 sm:mt-auto sm:flex sm:w-auto sm:flex-row sm:items-stretch sm:pt-4">
              <button
                onClick={() => {
                  const wasSaved = saved;
                  toggle(poster.id);
                  if (!wasSaved) {
                    play("chime");
                  }
                }}
                className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95"
                style={{
                  backgroundColor: saved ? "#FF6B6B" : "transparent",
                  color: saved ? "#121212" : "#F5F5F5",
                  border: `1px solid ${saved ? "#FF6B6B" : "rgba(255,255,255,0.15)"}`,
                }}
              >
                <Heart size={16} fill={saved ? "#121212" : "none"} />
                {saved ? "Pinned" : "Pin it"}
              </button>

              <button
                onClick={() => setCollectionOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-[#F5F5F5] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hoverable:hover:border-white/30 hoverable:hover:bg-white/10 active:scale-95"
              >
                <FolderPlus size={16} />
                Collection
              </button>
              <button
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-[#F5F5F5] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hoverable:hover:border-white/30 hoverable:hover:bg-white/10 active:scale-95"
              >
                <Share2 size={16} />
                Share
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    aria-label="More poster actions"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-[#F5F5F5] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hoverable:hover:border-white/30 hoverable:hover:bg-white/10 active:scale-95"
                  >
                    <MoreHorizontal size={16} />
                    More
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="border-white/15 bg-[#1c1c1c] text-[#F5F5F5]"
                >
                  {downloadSources.length > 0 && (
                    <>
                      <DropdownMenuLabel className="text-[11px] uppercase tracking-widest text-white/50">
                        Download
                      </DropdownMenuLabel>
                      {downloadSources.map((source) => (
                        <DropdownMenuItem key={source.kind} asChild>
                          <a
                            href={posterDownloadHref(poster!.id, source.kind)}
                            aria-label={`Download ${source.kind} poster, ${source.kind === "original" ? "JPEG or PNG, original quality" : "WebP, smaller file"}`}
                            className="flex-col items-start gap-0.5 py-2"
                          >
                            <span className="flex items-center gap-2">
                              <Download size={16} />
                              {source.kind === "original" ? "Original poster" : "Optimized poster"}
                            </span>
                            <span className="pl-6 text-xs text-white/50">
                              {source.kind === "original"
                                ? "JPEG/PNG · original quality"
                                : "WebP · smaller file"}
                            </span>
                          </a>
                        </DropdownMenuItem>
                      ))}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
  );

  // Skip content animation when navigating via keyboard (instant) per none-keyboard-navigation rule
  const skipAnimation = keyboardNavRef.current;
  return (
    <div
      onClick={handleClose}
      className="lightbox-root fixed inset-x-0 top-0 z-50 flex h-[100svh] items-center justify-center overflow-hidden md:inset-0 md:h-auto md:overflow-y-auto px-0 py-0 md:px-8 md:py-8 transition-opacity duration-200"
      style={{
        backgroundColor: "rgba(0,0,0,0.95)",
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      {/* Mobile dimming overlay when details are open — 100svh so it cannot
          paint into the overlay Safari toolbar the way inset-0 does. */}
      <div
        onClick={() => {
          setShowDetails(false);
          triggerHaptic();
        }}
        className={`fixed inset-x-0 top-0 z-20 h-[100svh] bg-black/60 transition-opacity duration-200 ease-[var(--ease-out)] md:hidden ${
          showDetails ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      <button
        onClick={handleClose}
        aria-label="Close"
        className="fixed right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-[#F5F5F5] backdrop-blur transition-transform duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/20 active:scale-90"
      >
        <X size={20} />
      </button>

      <div
        key={poster.id}
        onClick={(e) => e.stopPropagation()}
        className={`grid w-full h-full md:h-auto max-w-6xl gap-6 md:grid-cols-[3fr_2fr] ${
          skipAnimation ? "" : "animate-in fade-in zoom-in-95 duration-200 ease-out"
        }`}
      >
        <div
          className="flex flex-col items-center justify-center w-full h-full md:h-auto py-4 md:py-0"
          onTouchStart={handlePosterTouchStart}
          onTouchMove={handlePosterTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="relative flex items-start justify-center group/nav w-full">
            {/* Previous Arrow Button Indicator */}
            {prevPoster && onNavigate && (
              <button
                onClick={() => {
                  keyboardNavRef.current = false;
                  onNavigate(prevPoster);
                }}
                aria-label="Previous Poster"
                className="absolute left-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 border border-white/15 text-white/70 backdrop-blur-md opacity-0 hoverable:group-hover/nav:opacity-100 transition-[opacity,transform,background-color,color] duration-150 ease-[var(--ease-out)] hoverable:hover:bg-black/80 hoverable:hover:text-white active:scale-95 sm:flex hidden"
              >
                <span className="text-xs">←</span>
              </button>
            )}

            <div
              className={`relative flex items-center justify-center aspect-[2/3] max-h-[calc(100vh-120px)] md:max-h-[85vh] w-full max-w-[56.67vh] transition-transform duration-200 ease-[var(--ease-out)] rounded-xl ${
                imageStatus !== "loaded"
                  ? "bg-white/[0.05] border border-white/5"
                  : "border border-transparent"
              }`}
            >
              <PosterImage
                ref={setImageRef}
                key={`${poster.id}-${imagePurpose}`}
                poster={poster}
                purpose={imagePurpose}
                alt={`${poster.title} (${poster.year})`}
                onLoad={() => markImage("loaded")}
                onError={() => markImage("error")}
                onTerminalError={() => markImage("error")}
                onClick={() => setZoom((z) => !z)}
                className={`max-h-[calc(100vh-120px)] md:max-h-[85vh] w-full cursor-zoom-in rounded-lg object-contain transition-transform duration-200 ease-[var(--ease-out)] ${
                  imageStatus === "loaded" ? "opacity-100 scale-100" : "opacity-0 scale-95"
                }`}
                style={zoom ? { transform: "scale(1.25)", cursor: "zoom-out" } : undefined}
              />
              {imageStatus === "loading" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <div className="relative flex items-center justify-center">
                    <div className="absolute w-20 h-20 rounded-full bg-[#FF6B6B]/5 blur-xl animate-pulse" />
                    <FilmReelIcon
                      className="w-14 h-14 text-[#FF6B6B]/80 animate-spin"
                      style={{ animationDuration: "3.5s" }}
                    />
                  </div>
                  <span className="text-[10px] tracking-[0.25em] font-mono text-white/55 uppercase animate-pulse">
                    Loading Poster
                  </span>
                </div>
              )}
              {imageStatus === "error" && (
                <div
                  role="status"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center"
                >
                  <span className="text-[10px] tracking-[0.25em] font-mono text-white/55 uppercase">
                    Image unavailable
                  </span>
                  <span className="text-xs text-white/50">This poster could not be loaded.</span>
                </div>
              )}
            </div>

            {/* Next Arrow Button Indicator */}
            {nextPoster && onNavigate && (
              <button
                onClick={() => {
                  keyboardNavRef.current = false;
                  onNavigate(nextPoster);
                }}
                aria-label="Next Poster"
                className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 border border-white/15 text-white/70 backdrop-blur-md opacity-0 hoverable:group-hover/nav:opacity-100 transition-[opacity,transform,background-color,color] duration-150 ease-[var(--ease-out)] hoverable:hover:bg-black/80 hoverable:hover:text-white active:scale-95 sm:flex hidden"
              >
                <span className="text-xs">→</span>
              </button>
            )}
          </div>

          {/* Keyboard navigation helper */}
          {(prevPoster || nextPoster) && (
            <div className="mt-4 hidden sm:flex items-center justify-center gap-3 text-[10px] tracking-widest font-mono text-white/45 uppercase select-none tabular-nums">
              {prevPoster && (
                <span className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/15 text-white/55">
                    ←
                  </kbd>{" "}
                  PREV
                </span>
              )}
              {prevPoster && nextPoster && <span>·</span>}
              {nextPoster && (
                <span className="flex items-center gap-1.5">
                  NEXT{" "}
                  <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/15 text-white/55">
                    →
                  </kbd>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Desktop details */}
        <div className="hidden md:flex md:flex-col md:gap-4 overflow-y-auto px-0 py-0">
            <div>
              <div className="hidden md:flex items-start justify-between gap-4">
                <h2 className="text-3xl font-semibold leading-tight text-[#F5F5F5] sm:text-4xl flex-1 font-heading">
                  {poster.title}
                </h2>
              </div>
              <div className="mt-0 md:mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-white/70">
                <span className="font-medium text-white/80">{poster.year}</span>
                {((poster.seasonNumber !== undefined && poster.seasonNumber !== null) ||
                  poster.collectionName ||
                  poster.mediaType) && (
                  <>
                    <span className="text-white/30">•</span>
                    {poster.seasonNumber !== undefined && poster.seasonNumber !== null ? (
                      <span className="rounded bg-[#FF6B6B]/15 border border-[#FF6B6B]/25 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#FF6B6B] font-semibold">
                        Season {poster.seasonNumber}
                      </span>
                    ) : poster.collectionName ? (
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-white/70">
                        {poster.collectionName}
                      </span>
                    ) : (
                      <span className="text-xs text-white/65 capitalize font-medium">
                        {poster.mediaType}
                      </span>
                    )}
                  </>
                )}
                <span className="text-white/30">•</span>
                <div className="flex flex-wrap items-center text-xs text-white/65">
                  <span>{poster.style}</span>
                  {poster.genre.map((g) => (
                    <span key={g}>
                      <span className="mx-1 text-white/30">/</span>
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Structured Details Card */}
            <div className="rounded-xl border border-white/5 bg-white/[0.05] px-4 py-1 flex flex-col divide-y divide-white/5">
              {/* Artist Row */}
              <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                  Artist
                </span>
                <div className="text-sm text-white/85">
                  {poster.artists && poster.artists.length > 0 ? (
                    poster.artists.map((art, idx) => (
                      <span key={idx} className="inline-flex items-center flex-wrap">
                        {idx > 0 && <span className="mx-1 text-white/55">&</span>}
                        {isKnownArtistName(art.name) ? (
                          <Link
                            to="/artist/$slug"
                            params={{ slug: slugifyArtist(art.name) }}
                            preload="intent"
                            className="font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                          >
                            {art.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-white/60">{art.name || "Unknown"}</span>
                        )}
                      </span>
                    ))
                  ) : isKnownArtistName(poster.artist) ? (
                    <span className="inline-flex items-center flex-wrap">
                      <Link
                        to="/artist/$slug"
                        params={{ slug: slugifyArtist(poster.artist) }}
                        preload="intent"
                        className="font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                      >
                        {poster.artist}
                      </Link>
                    </span>
                  ) : (
                    <span className="font-medium text-white/60">
                      {(poster.artist as string | undefined)?.trim() || "Unknown"}
                    </span>
                  )}
                </div>
              </div>

              {/* Artist Social Row */}
              {artistSocials.length > 0 && (
                <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                    Artist Social
                  </span>
                  <div className="text-sm text-white/85 flex flex-wrap gap-x-3 gap-y-1">
                    {artistSocials.map((url, idx) => {
                      const displayLabel = (() => {
                        try {
                          const u = new URL(url);
                          return u.hostname.replace("www.", "");
                        } catch {
                          return "Portfolio";
                        }
                      })();
                      return (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                        >
                          <span>{displayLabel}</span>
                          <ExternalLink size={11} className="opacity-50" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Source Row */}
              <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                  Source
                </span>
                <div className="text-sm text-white/85">
                  {poster.sourceUrl ? (
                    <a
                      href={poster.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                    >
                      <span>{poster.source}</span>
                      <ExternalLink size={11} className="opacity-50" />
                    </a>
                  ) : (
                    <span className="text-[#F5F5F5]">{poster.source}</span>
                  )}
                </div>
              </div>

              {/* Databases Row */}
              {(poster.imdbId || poster.tmdbId) && (
                <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                    View On
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {poster.imdbId && (
                      <a
                        href={`https://www.imdb.com/title/${poster.imdbId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded bg-[#F5C518]/10 border border-[#F5C518]/20 px-2 py-0.5 text-[10px] font-semibold text-[#F5C518] hoverable:hover:bg-[#F5C518]/20 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
                      >
                        <ImdbIcon className="w-3 h-3 text-[#F5C518]" />
                        <span>IMDb</span>
                        <ExternalLink size={9} />
                      </a>
                    )}
                    {poster.tmdbId && (
                      <a
                        href={
                          poster.mediaType === "show"
                            ? `https://www.themoviedb.org/tv/${poster.tmdbId}`
                            : `https://www.themoviedb.org/movie/${poster.tmdbId}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded bg-[#01B4E4]/10 border border-[#01B4E4]/20 px-2 py-0.5 text-[10px] font-semibold text-[#01B4E4] hoverable:hover:bg-[#01B4E4]/20 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
                      >
                        <TmdbIcon className="w-3 h-3 text-[#01B4E4]" />
                        <span>TMDb</span>
                        <ExternalLink size={9} />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Libraries Row */}
              {poster.libraryNames && poster.libraryNames.length > 0 && (
                <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                    Libraries
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {poster.libraryNames.map((lib) => (
                      <span
                        key={lib}
                        className="rounded bg-[#FF6B6B]/5 border border-[#FF6B6B]/25 px-2 py-0.5 text-[10px] font-medium text-[#FF6B6B]/90"
                      >
                        {lib}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {poster.note && (
              <p className="border-l-2 border-white/15 pl-3.5 italic text-sm text-white/65 leading-relaxed py-0.5">
                "{poster.note}"
              </p>
            )}

            {(!poster.artist ||
              poster.artist.toLowerCase() === "unknown" ||
              !poster.source ||
              poster.source.toLowerCase() === "unknown") && (
              <p className="text-[11px] leading-relaxed text-white/50">
                Know the artist or source of this poster? Reach out via socials on the{" "}
                <Link
                  to="/about"
                  className="text-white/60 underline hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                >
                  About
                </Link>{" "}
                page so I can update the details!
              </p>
            )}

{actionButtons}
        </div>
      </div>

      {/* Mobile details bottom sheet (rounded drawer) */}
      <div className="md:hidden" onClick={(e) => e.stopPropagation()}>
        <RoundedDrawerProvider environment={drawerEnvironment ?? undefined}>
          {/*
            rounded-drawer resolves its theme variables on the portal layer
            (.rd-drawer-layer, a body child), so they have to live on an
            ancestor of that layer. Inline styles on the popup are invisible to
            it and fall back to the light theme (white sheet in light mode).
          */}
          <style>{`
            html.lightbox-open,
            html.lightbox-open body {
              background-color: #1c1c1c !important;
            }
            :root {
              --rounded-drawer-z-index: 50;
              --rounded-drawer-background: #1c1c1c;
              --rounded-drawer-surface: #1c1c1c;
              --rounded-drawer-text: #f5f5f5;
              --rounded-drawer-close-surface: #262626;
              --rounded-drawer-accent: #ff6b6b;
            }
            html.lightbox-open .rd-drawer-layer {
              height: 100lvh;
              overflow: visible;
            }
            html.lightbox-open .rd-scrim {
              height: 100svh;
            }
            .rd-drawer.lightbox-details-sheet {
              background-color: var(--rounded-drawer-surface, #1c1c1c);
            }
          `}</style>
          <div
            className="pointer-events-none fixed inset-x-0 z-40 pb-[max(1rem,env(safe-area-inset-bottom))]"
            style={{ bottom: "calc(100dvh - var(--rd-visible-bottom, 100dvh))" }}
          >
            <RoundedDrawer open={showDetails} onOpenChange={setShowDetails}>
              <RoundedDrawerTrigger
                className="pointer-events-auto w-full rounded-t-2xl border border-white/10 bg-[#1c1c1c]/95 px-6 py-3.5 text-left shadow-[0_-8px_30px_rgba(0,0,0,0.45)] backdrop-blur-md transition-[transform,background-color] duration-150 active:scale-[0.99] data-[popup-open]:pointer-events-none"
                // The peek advertises a swipe up; the drawer opens on tap, so
                // honour an upward drag on the peek as well.
                onTouchStart={(event) => {
                  peekSwipeStartYRef.current = event.touches[0]?.clientY ?? null;
                }}
                onTouchMove={(event) => {
                  const start = peekSwipeStartYRef.current;
                  if (start === null) return;
                  const current = event.touches[0]?.clientY;
                  if (current !== undefined && start - current > 24) {
                    peekSwipeStartYRef.current = null;
                    swipeOpenedRef.current = true;
                    suppressClickAfterSwipe();
                    triggerHaptic();
                    setShowDetails(true);
                  }
                }}
                onTouchEnd={(event) => {
                  finishSwipe(event);
                  peekSwipeStartYRef.current = null;
                }}
                onTouchCancel={() => {
                  swipeOpenedRef.current = false;
                  peekSwipeStartYRef.current = null;
                }}
              >
                <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/15" />
                <div className="flex w-full items-center justify-between">
                  <div className="min-w-0 flex-1 pr-4">
                    <span className="text-sm font-semibold text-[#F5F5F5]">{poster.title}</span>
                    <span className="ml-2 text-xs text-white/55">{poster.year}</span>
                  </div>
                  <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-white/45">
                    Swipe up
                    <span className="text-xs text-[#FF6B6B]">▲</span>
                  </span>
                </div>
              </RoundedDrawerTrigger>

              <RoundedDrawerContent
                className="lightbox-details-sheet text-left"
                style={{
                  "--rd-inset": "0px",
                  display: "flex",
                  flexDirection: "column",
                  textAlign: "left",
                  height: "auto",
                  maxHeight: "min(85dvh, calc(100dvh - 32px))",
                  paddingBottom:
                    "max(28px, calc(var(--rd-screen-bottom, 100dvh) - var(--rd-visible-bottom, 100dvh)), calc(100lvh - 100svh + env(safe-area-inset-bottom, 0px)), env(safe-area-inset-bottom, 0px))",
                } as React.CSSProperties}
              >
                <RoundedDrawerHeader
                  className="text-left"
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "1rem",
                  }}
                >
                  <div className="min-w-0">
                    <RoundedDrawerTitle className="text-2xl font-semibold leading-tight text-[#F5F5F5] font-heading">
                      {poster.title}
                    </RoundedDrawerTitle>
                  </div>
                  <RoundedDrawerClose
                    aria-label="Close details"
                    className="flex shrink-0 items-center gap-1.5 self-start text-[10px] font-mono uppercase tracking-wider text-white/55 transition-colors duration-150 hover:text-white"
                  >
                    <span>Swipe down</span>
                    <span className="text-[10px] text-[#FF6B6B]">▼</span>
                  </RoundedDrawerClose>
                </RoundedDrawerHeader>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 text-left">
                  <div className="flex flex-col gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-white/70">
                <span className="font-medium text-white/80">{poster.year}</span>
                {((poster.seasonNumber !== undefined && poster.seasonNumber !== null) ||
                  poster.collectionName ||
                  poster.mediaType) && (
                  <>
                    <span className="text-white/30">•</span>
                    {poster.seasonNumber !== undefined && poster.seasonNumber !== null ? (
                      <span className="rounded bg-[#FF6B6B]/15 border border-[#FF6B6B]/25 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#FF6B6B] font-semibold">
                        Season {poster.seasonNumber}
                      </span>
                    ) : poster.collectionName ? (
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-white/70">
                        {poster.collectionName}
                      </span>
                    ) : (
                      <span className="text-xs text-white/65 capitalize font-medium">
                        {poster.mediaType}
                      </span>
                    )}
                  </>
                )}
                <span className="text-white/30">•</span>
                <div className="flex flex-wrap items-center text-xs text-white/65">
                  <span>{poster.style}</span>
                  {poster.genre.map((g) => (
                    <span key={g}>
                      <span className="mx-1 text-white/30">/</span>
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Structured Details Card */}
            <div className="rounded-xl border border-white/5 bg-white/[0.05] px-4 py-1 flex flex-col divide-y divide-white/5">
              {/* Artist Row */}
              <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                  Artist
                </span>
                <div className="text-sm text-white/85">
                  {poster.artists && poster.artists.length > 0 ? (
                    poster.artists.map((art, idx) => (
                      <span key={idx} className="inline-flex items-center flex-wrap">
                        {idx > 0 && <span className="mx-1 text-white/55">&</span>}
                        {isKnownArtistName(art.name) ? (
                          <Link
                            to="/artist/$slug"
                            params={{ slug: slugifyArtist(art.name) }}
                            preload="intent"
                            className="font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                          >
                            {art.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-white/60">{art.name || "Unknown"}</span>
                        )}
                      </span>
                    ))
                  ) : isKnownArtistName(poster.artist) ? (
                    <span className="inline-flex items-center flex-wrap">
                      <Link
                        to="/artist/$slug"
                        params={{ slug: slugifyArtist(poster.artist) }}
                        preload="intent"
                        className="font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                      >
                        {poster.artist}
                      </Link>
                    </span>
                  ) : (
                    <span className="font-medium text-white/60">
                      {(poster.artist as string | undefined)?.trim() || "Unknown"}
                    </span>
                  )}
                </div>
              </div>

              {/* Artist Social Row */}
              {artistSocials.length > 0 && (
                <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                    Artist Social
                  </span>
                  <div className="text-sm text-white/85 flex flex-wrap gap-x-3 gap-y-1">
                    {artistSocials.map((url, idx) => {
                      const displayLabel = (() => {
                        try {
                          const u = new URL(url);
                          return u.hostname.replace("www.", "");
                        } catch {
                          return "Portfolio";
                        }
                      })();
                      return (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                        >
                          <span>{displayLabel}</span>
                          <ExternalLink size={11} className="opacity-50" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Source Row */}
              <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                  Source
                </span>
                <div className="text-sm text-white/85">
                  {poster.sourceUrl ? (
                    <a
                      href={poster.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#F5F5F5] underline underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                    >
                      <span>{poster.source}</span>
                      <ExternalLink size={11} className="opacity-50" />
                    </a>
                  ) : (
                    <span className="text-[#F5F5F5]">{poster.source}</span>
                  )}
                </div>
              </div>

              {/* Databases Row */}
              {(poster.imdbId || poster.tmdbId) && (
                <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                    View On
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {poster.imdbId && (
                      <a
                        href={`https://www.imdb.com/title/${poster.imdbId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded bg-[#F5C518]/10 border border-[#F5C518]/20 px-2 py-0.5 text-[10px] font-semibold text-[#F5C518] hoverable:hover:bg-[#F5C518]/20 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
                      >
                        <ImdbIcon className="w-3 h-3 text-[#F5C518]" />
                        <span>IMDb</span>
                        <ExternalLink size={9} />
                      </a>
                    )}
                    {poster.tmdbId && (
                      <a
                        href={
                          poster.mediaType === "show"
                            ? `https://www.themoviedb.org/tv/${poster.tmdbId}`
                            : `https://www.themoviedb.org/movie/${poster.tmdbId}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded bg-[#01B4E4]/10 border border-[#01B4E4]/20 px-2 py-0.5 text-[10px] font-semibold text-[#01B4E4] hoverable:hover:bg-[#01B4E4]/20 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
                      >
                        <TmdbIcon className="w-3 h-3 text-[#01B4E4]" />
                        <span>TMDb</span>
                        <ExternalLink size={9} />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Libraries Row */}
              {poster.libraryNames && poster.libraryNames.length > 0 && (
                <div className="grid grid-cols-[85px_1fr] items-center gap-4 py-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                    Libraries
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {poster.libraryNames.map((lib) => (
                      <span
                        key={lib}
                        className="rounded bg-[#FF6B6B]/5 border border-[#FF6B6B]/25 px-2 py-0.5 text-[10px] font-medium text-[#FF6B6B]/90"
                      >
                        {lib}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {poster.note && (
              <p className="border-l-2 border-white/15 pl-3.5 italic text-sm text-white/65 leading-relaxed py-0.5">
                "{poster.note}"
              </p>
            )}

            {(!poster.artist ||
              poster.artist.toLowerCase() === "unknown" ||
              !poster.source ||
              poster.source.toLowerCase() === "unknown") && (
              <p className="text-[11px] leading-relaxed text-white/50">
                Know the artist or source of this poster? Reach out via socials on the{" "}
                <Link
                  to="/about"
                  className="text-white/60 underline hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                >
                  About
                </Link>{" "}
                page so I can update the details!
              </p>
            )}

                  </div>
                </div>
                <div className="mt-2 shrink-0 border-t border-white/10 pt-3 text-left">
                  {actionButtons}
                </div>
              </RoundedDrawerContent>
            </RoundedDrawer>
          </div>
        </RoundedDrawerProvider>
      </div>

      {/* ShareModal with exit animation */}
      {shareOpen && <ShareModal poster={poster} onClose={() => setShareOpen(false)} />}
      {poster && (
        <AddToCollectionModal
          open={collectionOpen}
          onOpenChange={setCollectionOpen}
          posterId={poster.id}
          posterTitle={poster.title}
        />
      )}
    </div>
  );
}
