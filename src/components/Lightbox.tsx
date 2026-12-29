import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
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
import { detectEnvironment, subscribeEnvironment, type IPhoneEnvironment } from "iphone-geometry";
import {
  RoundedDrawer,
  RoundedDrawerBody,
  RoundedDrawerClose,
  RoundedDrawerContent,
  RoundedDrawerDescription,
  RoundedDrawerFooter,
  RoundedDrawerHeader,
  RoundedDrawerProvider,
  RoundedDrawerTitle,
  RoundedDrawerTrigger,
  canRenderUnderToolbar,
} from "rounded-drawer";
import { Link } from "@tanstack/react-router";
import { createPortal } from "react-dom";
import { ShareModal } from "./ShareModal";
import { AddToCollectionModal } from "./AddToCollectionModal";
import { PosterImage } from "./PosterImage";
import {
  getPosterDownloadSources,
  getPosterImageCandidates,
  getPosterImageUrl,
} from "@/lib/poster-images";
import { posterDownloadHref } from "@/lib/download-image";
import { buildPosterAmbientBackground } from "@/lib/collection-hero";
import { classifyDrawerBrowser } from "@/lib/drawer-browser";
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

function MobileViewportLock({
  resetKey,
  unlocked,
  savedScrollRef,
}: {
  resetKey: string;
  unlocked: boolean;
  savedScrollRef: React.MutableRefObject<number>;
}) {
  useLayoutEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    savedScrollRef.current = window.scrollY;
    return () => {
      document.documentElement.classList.remove("lightbox-open");
      if (savedScrollRef.current > 0 && window.scrollY !== savedScrollRef.current) {
        window.scrollTo(0, savedScrollRef.current);
      }
    };
  }, [savedScrollRef]);

  useLayoutEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const root = document.documentElement;
    if (unlocked) {
      root.classList.remove("lightbox-open");
      if (savedScrollRef.current > 0 && window.scrollY !== savedScrollRef.current) {
        window.scrollTo(0, savedScrollRef.current);
      }
      return;
    }
    root.classList.add("lightbox-open");
    if (window.scrollY !== 0) window.scrollTo(0, 0);
    // The rounded drawer is not fixed: its viewport is absolutely positioned at
    // the document origin (the layer collapses to `display: contents`). Any
    // document scroll therefore drags the whole sheet up, out from under the
    // Safari toolbar. `overflow: hidden` does not stop programmatic or
    // focus-driven scrolling, so pin the document while the shell is locked.
    // The class check keeps the pin out of the way once the lightbox closes and
    // the archive scroll position is restored.
    const pinDocument = () => {
      if (window.scrollY !== 0 && root.classList.contains("lightbox-open")) {
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("scroll", pinDocument, { passive: true });
    return () => window.removeEventListener("scroll", pinDocument);
  }, [unlocked, resetKey, savedScrollRef]);

  return null;
}

/** Geometry fields that must hold still before the drawer can trust a sample. */
function drawerEnvSignature(env: IPhoneEnvironment): string {
  return [
    env.mode,
    env.topInset,
    env.visibleBottom,
    env.largeViewportHeight,
    env.toolbarSideInset,
    env.screenWidth,
    env.screenHeight,
  ].join(":");
}

/** Reapply the last under-toolbar sample when Safari flickers mode/inset (e.g. after Share). */
function stabilizeDrawerEnvironment(
  raw: IPhoneEnvironment,
  lastAlignedEnv: MutableRefObject<IPhoneEnvironment | null>,
): IPhoneEnvironment {
  let next = raw;
  const cached = lastAlignedEnv.current;
  if (
    !canRenderUnderToolbar(next) &&
    cached &&
    next.hasCornerData &&
    !next.landscape &&
    cached.screenWidth === next.screenWidth &&
    cached.screenHeight === next.screenHeight
  ) {
    next = {
      ...next,
      mode: cached.mode,
      topInset: cached.topInset,
      toolbarSideInset: cached.toolbarSideInset ?? next.toolbarSideInset,
      compactExpandedBottom: cached.compactExpandedBottom ?? next.compactExpandedBottom,
      visibleBottom: next.visibleBottom ?? cached.visibleBottom,
    };
  }
  if (canRenderUnderToolbar(next)) {
    lastAlignedEnv.current = next;
  }
  return next;
}

function useDrawerEnvironment(): {
  env: IPhoneEnvironment | null;
  resyncDrawerGeometry: () => void;
} {
  const lastAlignedEnv = useRef<IPhoneEnvironment | null>(null);
  const [env, setEnv] = useState<IPhoneEnvironment | null>(null);
  const resyncRef = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    let sampleTimer: number | undefined;
    // Safari animates its toolbar whenever the viewport changes: scrolling to
    // the top on mount, the share modal's scroll lock, rotation. A sample taken
    // mid-animation reads a transient visible height, which flips
    // canRenderUnderToolbar off and leaves the sheet sitting above the toolbar.
    // After every change, keep sampling until the geometry holds steady, so
    // only settled values ever reach the drawer.
    const publish = (raw: IPhoneEnvironment) => {
      setEnv(stabilizeDrawerEnvironment(raw, lastAlignedEnv));
    };

    const settle = () => {
      window.clearInterval(sampleTimer);
      let previous: string | null = null;
      let samples = 0;
      sampleTimer = window.setInterval(() => {
        const next = stabilizeDrawerEnvironment(detectEnvironment(), lastAlignedEnv);
        const signature = drawerEnvSignature(next);
        samples += 1;
        publish(next);
        if (samples >= 16 || (samples >= 4 && signature === previous)) {
          window.clearInterval(sampleTimer);
          return;
        }
        previous = signature;
      }, 100);
    };

    const resync = () => {
      publish(detectEnvironment());
      settle();
    };

    resyncRef.current = resync;
    resync();
    const unsubscribe = subscribeEnvironment((raw) => {
      publish(raw);
      settle();
    });

    return () => {
      resyncRef.current = null;
      unsubscribe();
      window.clearInterval(sampleTimer);
    };
  }, []);

  const resyncDrawerGeometry = useCallback(() => {
    resyncRef.current?.();
  }, []);

  return { env, resyncDrawerGeometry };
}

function socialLinkLabel(url: string, artistName: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host === "x.com" || host === "twitter.com") {
      return artistName ? `${artistName} on X` : "X";
    }
    return host;
  } catch {
    return "Portfolio";
  }
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
      <span className="text-xs font-medium uppercase leading-tight tracking-wider text-white/55">
        {label}
      </span>
      <div className="min-w-0 break-words text-sm text-[#F5F5F5]">{children}</div>
    </div>
  );
}

// --ease-drawer gives a responsive physical launch & smooth settle for shared-element jumps;
// --ease-in-out glides rest-to-origin returns cleanly across wide grids;
// --ease-out drives scrim, chrome, and opacity crossfades.
const FLIP_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";
const RETURN_EASING = "cubic-bezier(0.77, 0, 0.175, 1)";
const SCRIM_EASING = "cubic-bezier(0.23, 1, 0.32, 1)";
const JUMP_OPEN_MIN_DURATION = 280;
const JUMP_OPEN_MAX_DURATION = 380;
const JUMP_CLOSE_MIN_DURATION = 240;
const JUMP_CLOSE_MAX_DURATION = 360;

function computeFlipDuration(distancePx: number, minMs: number, maxMs: number, pxSlope: number): number {
  const raw = minMs - 30 + distancePx * pxSlope;
  return Math.round(Math.min(maxMs, Math.max(minMs, raw)));
}

function computeFlipGeometry(
  sourceRect: DOMRect,
  destRect: DOMRect,
): { transform: string; distance: number } | null {
  if (
    sourceRect.width <= 0 ||
    sourceRect.height <= 0 ||
    destRect.width <= 0 ||
    destRect.height <= 0
  ) {
    return null;
  }
  const dx = sourceRect.left + sourceRect.width / 2 - (destRect.left + destRect.width / 2);
  const dy = sourceRect.top + sourceRect.height / 2 - (destRect.top + destRect.height / 2);
  const s = Math.max(
    0.15,
    Math.min(2.5, Math.min(sourceRect.width / destRect.width, sourceRect.height / destRect.height)),
  );
  return {
    transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${s.toFixed(4)})`,
    distance: Math.hypot(dx, dy),
  };
}

function findVisibleSourceTarget(posterId: string): { el: HTMLElement; rect: DOMRect } | null {
  if (typeof document === "undefined" || typeof CSS === "undefined") return null;
  const nodes = document.querySelectorAll<HTMLElement>(
    `[data-poster-source-id="${CSS.escape(posterId)}"]`,
  );
  for (const node of nodes) {
    if (node.closest(".lightbox-root") || node.closest(".sr-only")) continue;
    const target = node.querySelector<HTMLElement>("img") ?? node;
    const rect = target.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
      return { el: target, rect };
    }
  }
  return null;
}

interface Props {
  poster: Poster | null;
  posters?: Poster[];
  initialSourceRect?: DOMRect | null;
  onNavigate?: (p: Poster) => void;
  onClose: () => void;
}

export function Lightbox({
  poster,
  posters = [],
  initialSourceRect = null,
  onNavigate,
  onClose,
}: Props) {
  const { isSaved, toggle } = useSaved();
  const [collectionOpen, setCollectionOpen] = useState(false);
  const downloadSources = useMemo(() => (poster ? getPosterDownloadSources(poster) : []), [poster]);

  const [zoom, setZoom] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [imageState, setImageState] = useState<ImageLoadState>(INITIAL_IMAGE_LOAD_STATE);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [posterAspect, setPosterAspect] = useState<number | null>(null);
  const imageCleanupRef = useRef<(() => void) | null>(null);
  const previewCleanupRef = useRef<(() => void) | null>(null);
  const [closing, setClosing] = useState(false);
  const [closingScrollTop, setClosingScrollTop] = useState<number | null>(null);
  const savedMobileScrollRef = useRef<number>(0);
  const lightboxRootRef = useRef<HTMLDivElement>(null);
  const scrimLayerRef = useRef<HTMLDivElement>(null);
  const stageFrameRef = useRef<HTMLDivElement>(null);
  const ambientLayerRef = useRef<HTMLDivElement>(null);
  const desktopDetailsRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const hiddenSourceElRef = useRef<HTMLElement | null>(null);
  const activeAnimRef = useRef<Animation | null>(null);
  const secondaryAnimsRef = useRef<Animation[]>([]);
  const hasNavigatedInSessionRef = useRef(false);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const restoreHiddenSource = useCallback(() => {
    if (hiddenSourceElRef.current) {
      hiddenSourceElRef.current.style.visibility = "";
      hiddenSourceElRef.current = null;
    }
  }, []);

  const hideSourceElement = useCallback(
    (el: HTMLElement | null) => {
      if (hiddenSourceElRef.current === el) return;
      restoreHiddenSource();
      if (el) {
        el.style.visibility = "hidden";
        hiddenSourceElRef.current = el;
      }
    },
    [restoreHiddenSource],
  );

  const cancelStageAnim = useCallback(() => {
    const anim = activeAnimRef.current;
    if (!anim) return;
    anim.onfinish = null;
    anim.oncancel = null;
    anim.cancel();
    activeAnimRef.current = null;
  }, []);

  const cancelActiveAnims = useCallback(() => {
    cancelStageAnim();
    for (const anim of secondaryAnimsRef.current) anim.cancel();
    secondaryAnimsRef.current = [];
  }, [cancelStageAnim]);

  // Mobile bottom sheet state
  const [showDetails, setShowDetails] = useState(false);
  const [sheetPresent, setSheetPresent] = useState(false);
  const peekTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerSheetRef = useRef<HTMLDivElement>(null);
  const { env: drawerEnv, resyncDrawerGeometry } = useDrawerEnvironment();
  const drawerBrowser = useMemo(
    () => (drawerEnv ? classifyDrawerBrowser(drawerEnv) : null),
    [drawerEnv],
  );
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!drawerBrowser) return;
    root.dataset.drawerBrowser = drawerBrowser.kind;
    root.dataset.drawerDisplay = drawerBrowser.display;
    return () => {
      delete root.dataset.drawerBrowser;
      delete root.dataset.drawerDisplay;
    };
  }, [drawerBrowser]);
  const peekBottomRadius =
    drawerEnv && canRenderUnderToolbar(drawerEnv) && drawerEnv.device.radius !== null
      ? Math.max(0, drawerEnv.device.radius - 8)
      : 24;
  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const touchLastYRef = useRef<number | null>(null);
  const isDraggingPosterRef = useRef(false);

  const syncDrawerPeekVisibility = useCallback(() => {
    const trigger = peekTriggerRef.current;
    const drawer = drawerSheetRef.current;
    if (!trigger) return;
    if (!drawer) {
      trigger.style.opacity = "1";
      trigger.style.pointerEvents = "auto";
      return;
    }

    const triggerRect = trigger.getBoundingClientRect();
    const drawerRect = drawer.getBoundingClientRect();
    if (triggerRect.height === 0 || drawerRect.height === 0) return;

    // Cross-switch at the exact peek top boundary so the sliding sheet neither
    // exposes a second sheet underneath while open nor vanishes into black on close.
    const drawerCoversPeek = drawerRect.top <= triggerRect.top + 2;
    if (drawerCoversPeek) {
      drawer.style.opacity = "1";
      trigger.style.opacity = "0";
      trigger.style.pointerEvents = "none";
    } else {
      drawer.style.opacity = "0";
      trigger.style.opacity = "1";
      trigger.style.pointerEvents = "auto";
    }
  }, []);

  const setDrawerRef = useCallback(
    (node: HTMLDivElement | null) => {
      drawerSheetRef.current = node;
      if (node && sheetPresent) {
        syncDrawerPeekVisibility();
      }
    },
    [sheetPresent, syncDrawerPeekVisibility],
  );

  useLayoutEffect(() => {
    const trigger = peekTriggerRef.current;
    if (!sheetPresent) {
      if (trigger) {
        trigger.style.opacity = "";
        trigger.style.pointerEvents = "";
      }
      return;
    }

    let rafId = 0;
    const tick = () => {
      syncDrawerPeekVisibility();
      rafId = requestAnimationFrame(tick);
    };
    syncDrawerPeekVisibility();
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (peekTriggerRef.current) {
        peekTriggerRef.current.style.opacity = "";
        peekTriggerRef.current.style.pointerEvents = "";
      }
      if (drawerSheetRef.current) {
        drawerSheetRef.current.style.opacity = "";
      }
    };
  }, [sheetPresent, syncDrawerPeekVisibility]);

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.type === "touchend" && e.touches.length > 0) return;
    if (!isDraggingPosterRef.current) return;
    isDraggingPosterRef.current = false;
    const startY = touchStartYRef.current;
    const lastY = touchLastYRef.current;
    touchStartYRef.current = null;
    touchLastYRef.current = null;

    if (zoom || showDetails || closingRef.current) {
      if (stageFrameRef.current) {
        stageFrameRef.current.style.transform = "";
      }
      return;
    }

    const distance = Math.max(0, (lastY ?? startY ?? 0) - (startY ?? 0));
    const elapsedMs = Math.max(16, performance.now() - touchStartTimeRef.current);
    const velocity = distance / elapsedMs;

    if (distance > 90 || velocity > 0.11) {
      triggerHaptic();
      handleClose();
      return;
    }

    const frame = stageFrameRef.current;
    if (frame && frame.style.transform) {
      const from = frame.style.transform;
      frame.style.transform = "";
      if (typeof frame.animate === "function") {
        activeAnimRef.current = frame.animate(
          [{ transform: from }, { transform: "translate3d(0, 0, 0) scale(1)" }],
          { duration: 300, easing: FLIP_EASING },
        );
      }
    }
  };

  const handlePosterTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || zoom || closingRef.current || showDetails) return;
    touchStartYRef.current = e.touches[0].clientY;
    touchLastYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = performance.now();
    isDraggingPosterRef.current = true;
    cancelStageAnim();
  };

  // Swipe down on the poster tracks the finger and dismisses on distance or velocity;
  // the sheet itself is opened and dismissed by rounded-drawer's own trigger and swipe handling.
  const handlePosterTouchMove = (e: React.TouchEvent) => {
    if (
      !isDraggingPosterRef.current ||
      touchStartYRef.current === null ||
      e.touches.length !== 1 ||
      zoom ||
      showDetails ||
      closingRef.current
    ) {
      return;
    }
    const currentY = e.touches[0].clientY;
    const rawDy = currentY - touchStartYRef.current;
    touchLastYRef.current = currentY;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !stageFrameRef.current) return;

    const dy = rawDy < 0 ? rawDy * 0.2 : rawDy <= 140 ? rawDy : 140 + (rawDy - 140) * 0.45;
    const scale = Math.max(0.88, 1 - Math.max(0, dy) / 1400);
    stageFrameRef.current.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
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

  const primaryArtistName = poster
    ? ((poster.artists?.find((art) => isKnownArtistName(art.name))?.name ??
        (isKnownArtistName(poster.artist) ? poster.artist : "")) as string)
    : "";
  const posterGenres = poster ? poster.genre.join(" / ") : "";

  const imagePurpose = zoom ? "original" : "detail";
  const imageUrl = poster ? getPosterImageUrl(poster, imagePurpose) : null;
  const imageCandidates = poster ? getPosterImageCandidates(poster, imagePurpose) : [];
  const finalCandidate = imageCandidates[imageCandidates.length - 1] ?? null;
  const imageKey = poster && imageUrl ? `${poster.id}:${imageUrl}` : null;
  const imageStatus = imageStatusForKey(imageState, imageKey);

  const markImage = (status: "loaded" | "error") => {
    if (imageKey) setImageState(withImageStatus(imageKey, status));
  };

  const updateAspectFromImage = useCallback((image: HTMLImageElement) => {
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      const ratio = image.naturalWidth / image.naturalHeight;
      setPosterAspect((prev) => (prev !== null && Math.abs(prev - ratio) < 0.01 ? prev : ratio));
    }
  }, []);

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

        if (status === "loaded") {
          updateAspectFromImage(image);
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
    [imageKey, finalCandidate, updateAspectFromImage],
  );

  const setPreviewRef = useCallback(
    (image: HTMLImageElement | null) => {
      previewCleanupRef.current?.();
      previewCleanupRef.current = null;

      if (!image || !poster) return;

      const resolvePreview = () => {
        if (image.complete && image.naturalWidth > 0) {
          updateAspectFromImage(image);
          setPreviewLoaded(true);
        }
      };

      resolvePreview();
      image.addEventListener("load", resolvePreview);
      previewCleanupRef.current = () => {
        image.removeEventListener("load", resolvePreview);
      };
    },
    [poster?.id, updateAspectFromImage],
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
      previewCleanupRef.current?.();
      previewCleanupRef.current = null;
    },
    [],
  );

  // Desktop still locks body overflow directly; mobile uses html.lightbox-open
  // (via MobileViewportLock) so body locks without breaking rounded-drawer.
  useEffect(() => {
    if (!poster) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        restoreHiddenSource();
        setClosing(true);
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
    if (!mobile.matches) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [poster, prevPoster, nextPoster, onNavigate, onClose, restoreHiddenSource]);

  // Reset transient state on poster change
  const prevPosterIdRef = useRef<string | null>(null);
  useEffect(() => {
    setZoom(false);
    setCopied(false);
    setPreviewLoaded(false);
    setPosterAspect(null);
    setShowDetails(false);
    setSheetPresent(false);
    setClosing(false);
    setClosingScrollTop(null);
    closingRef.current = false;
    isDraggingPosterRef.current = false;
    touchStartYRef.current = null;
    touchLastYRef.current = null;

    if (poster) {
      if (prevPosterIdRef.current && prevPosterIdRef.current !== poster.id) {
        hasNavigatedInSessionRef.current = true;
        play("bloom");
      }
      prevPosterIdRef.current = poster.id;
    } else {
      prevPosterIdRef.current = null;
      hasNavigatedInSessionRef.current = false;
    }

    // Reset keyboard flag after each navigation
    keyboardNavRef.current = false;
  }, [poster]);

  useLayoutEffect(() => {
    if (!poster) return;
    const frame = stageFrameRef.current;
    if (!frame || typeof frame.animate !== "function") return;

    cancelActiveAnims();

    if (keyboardNavRef.current) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobileViewport =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(max-width: 767px)").matches;

    if (reducedMotion) {
      activeAnimRef.current = frame.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 160,
        easing: SCRIM_EASING,
      });
      if (!hasNavigatedInSessionRef.current) {
        if (!mobileViewport && scrimLayerRef.current && typeof scrimLayerRef.current.animate === "function") {
          secondaryAnimsRef.current.push(
            scrimLayerRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 160,
              easing: SCRIM_EASING,
            }),
          );
        }
        if (ambientLayerRef.current && typeof ambientLayerRef.current.animate === "function") {
          secondaryAnimsRef.current.push(
            ambientLayerRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 160,
              easing: SCRIM_EASING,
            }),
          );
        }
        if (desktopDetailsRef.current && typeof desktopDetailsRef.current.animate === "function") {
          secondaryAnimsRef.current.push(
            desktopDetailsRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 160,
              easing: SCRIM_EASING,
            }),
          );
        }
      }
    } else if (!hasNavigatedInSessionRef.current && initialSourceRect) {
      const flip = computeFlipGeometry(initialSourceRect, frame.getBoundingClientRect());
      if (flip) {
        const src = findVisibleSourceTarget(poster.id);
        if (src) hideSourceElement(src.el);
      }
      const openDurationMs = flip
        ? computeFlipDuration(flip.distance, JUMP_OPEN_MIN_DURATION, JUMP_OPEN_MAX_DURATION, 0.12)
        : 200;
      const enterAnim = frame.animate(
        [
          {
            transform: flip?.transform ?? "translate3d(0, 0, 0) scale(0.95)",
            opacity: flip ? 1 : 0,
          },
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
        ],
        { duration: openDurationMs, easing: flip ? FLIP_EASING : SCRIM_EASING },
      );
      enterAnim.onfinish = () => {
        if (activeAnimRef.current === enterAnim && !closingRef.current) restoreHiddenSource();
      };
      enterAnim.oncancel = () => {
        if (activeAnimRef.current === enterAnim && !closingRef.current) restoreHiddenSource();
      };
      activeAnimRef.current = enterAnim;
    } else {
      const startScale = hasNavigatedInSessionRef.current ? "0.96" : "0.95";
      activeAnimRef.current = frame.animate(
        [
          { transform: `translate3d(0, 0, 0) scale(${startScale})`, opacity: 0 },
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
        ],
        { duration: 200, easing: SCRIM_EASING },
      );
    }

    if (!reducedMotion && !hasNavigatedInSessionRef.current) {
      if (!mobileViewport && scrimLayerRef.current && typeof scrimLayerRef.current.animate === "function") {
        secondaryAnimsRef.current.push(
          scrimLayerRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 180,
            easing: SCRIM_EASING,
          }),
        );
      }
      if (ambientLayerRef.current && typeof ambientLayerRef.current.animate === "function") {
        secondaryAnimsRef.current.push(
          ambientLayerRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 220,
            easing: SCRIM_EASING,
          }),
        );
      }
      if (desktopDetailsRef.current && typeof desktopDetailsRef.current.animate === "function") {
        secondaryAnimsRef.current.push(
          desktopDetailsRef.current.animate(
            [
              { transform: "translate3d(0, 8px, 0)", opacity: 0 },
              { transform: "translate3d(0, 0, 0)", opacity: 1 },
            ],
            { duration: 220, delay: 40, easing: SCRIM_EASING, fill: "backwards" },
          ),
        );
      }
      if (closeBtnRef.current && typeof closeBtnRef.current.animate === "function") {
        secondaryAnimsRef.current.push(
          closeBtnRef.current.animate(
            [
              { transform: "scale(0.9)", opacity: 0 },
              { transform: "scale(1)", opacity: 1 },
            ],
            { duration: 180, delay: 50, easing: FLIP_EASING, fill: "backwards" },
          ),
        );
      }
      if (mobileViewport && peekTriggerRef.current && typeof peekTriggerRef.current.animate === "function") {
        secondaryAnimsRef.current.push(
          peekTriggerRef.current.animate(
            [
              { transform: "translate3d(0, 100%, 0)", opacity: 0 },
              { transform: "translate3d(0, 0, 0)", opacity: 1 },
            ],
            { duration: 240, delay: 30, easing: FLIP_EASING, fill: "backwards" },
          ),
        );
      }
    }

    return () => {
      if (!closingRef.current) {
        cancelActiveAnims();
        restoreHiddenSource();
      }
    };
  }, [poster?.id, cancelActiveAnims, restoreHiddenSource]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      cancelActiveAnims();
      restoreHiddenSource();
    },
    [cancelActiveAnims, restoreHiddenSource],
  );

  const handleClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setShowDetails(false);
    setSheetPresent(false);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      const targetScroll = savedMobileScrollRef.current;
      document.documentElement.classList.remove("lightbox-open");
      if (targetScroll > 0) window.scrollTo(0, targetScroll);
      if (lightboxRootRef.current) {
        lightboxRootRef.current.style.top = `${targetScroll}px`;
      }
      setClosingScrollTop(targetScroll);
    }

    const frame = stageFrameRef.current;
    const scrim = scrimLayerRef.current;
    const ambient = ambientLayerRef.current;
    const details = desktopDetailsRef.current;
    const closeBtn = closeBtnRef.current;
    const peekTrigger = peekTriggerRef.current;
    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const parseOpacity = (el: HTMLElement | null) => {
      if (!el) return 1;
      const parsed = Number.parseFloat(getComputedStyle(el).opacity || "1");
      return Number.isFinite(parsed) ? parsed : 1;
    };

    const scrimStartOpacity = parseOpacity(scrim);
    const ambientStartOpacity = parseOpacity(ambient);
    const detailsStartOpacity = parseOpacity(details);

    for (const anim of secondaryAnimsRef.current) anim.cancel();
    secondaryAnimsRef.current = [];

    let hasTargetRect = false;
    let closeDurationMs = JUMP_CLOSE_MIN_DURATION;
    if (frame) {
      // Capture live transform & opacity before cancelling active WAAPI and clearing drag inline styles.
      const computed = getComputedStyle(frame);
      const startTransform =
        computed.transform && computed.transform !== "none"
          ? computed.transform
          : "translate3d(0, 0, 0) scale(1)";
      const parsedFrameOpacity = Number.parseFloat(computed.opacity || "1");
      const startOpacity = Number.isFinite(parsedFrameOpacity) ? parsedFrameOpacity : 1;
      cancelStageAnim();
      frame.style.transform = "";

      if (typeof frame.animate === "function") {
        if (reducedMotion) {
          activeAnimRef.current = frame.animate(
            [{ opacity: startOpacity }, { opacity: 0 }],
            { duration: 160, easing: SCRIM_EASING, fill: "forwards" },
          );
        } else if (poster) {
          const destTarget = findVisibleSourceTarget(poster.id);
          const exitFlip = destTarget
            ? computeFlipGeometry(destTarget.rect, frame.getBoundingClientRect())
            : null;
          if (destTarget && exitFlip) {
            hasTargetRect = true;
            closeDurationMs = computeFlipDuration(
              exitFlip.distance,
              JUMP_CLOSE_MIN_DURATION,
              JUMP_CLOSE_MAX_DURATION,
              0.15,
            );
            const fromRest =
              startTransform === "translate3d(0, 0, 0) scale(1)" ||
              startTransform === "matrix(1, 0, 0, 1, 0, 0)";
            hideSourceElement(destTarget.el);
            activeAnimRef.current = frame.animate(
              [
                { transform: startTransform, opacity: startOpacity },
                { transform: exitFlip.transform, opacity: 1 },
              ],
              {
                duration: closeDurationMs,
                easing: fromRest ? RETURN_EASING : FLIP_EASING,
                fill: "forwards",
              },
            );
          } else {
            activeAnimRef.current = frame.animate(
              [
                { transform: startTransform, opacity: startOpacity },
                { transform: "translate3d(0, 0, 0) scale(0.96)", opacity: 0 },
              ],
              { duration: 200, easing: SCRIM_EASING, fill: "forwards" },
            );
          }
        }
      }
    }

    const exitMs = reducedMotion ? 160 : hasTargetRect ? closeDurationMs : 200;

    if (scrim && typeof scrim.animate === "function") {
      secondaryAnimsRef.current.push(
        scrim.animate([{ opacity: scrimStartOpacity }, { opacity: 0 }], {
          duration: exitMs,
          easing: SCRIM_EASING,
          fill: "forwards",
        }),
      );
    }

    if (ambient && typeof ambient.animate === "function") {
      secondaryAnimsRef.current.push(
        ambient.animate([{ opacity: ambientStartOpacity }, { opacity: 0 }], {
          duration: reducedMotion ? 160 : Math.min(260, Math.round(exitMs * 0.72)),
          easing: SCRIM_EASING,
          fill: "forwards",
        }),
      );
    }

    if (details && typeof details.animate === "function") {
      secondaryAnimsRef.current.push(
        details.animate([{ opacity: detailsStartOpacity }, { opacity: 0 }], {
          duration: reducedMotion ? 160 : 140,
          easing: SCRIM_EASING,
          fill: "forwards",
        }),
      );
    }

    if (closeBtn && typeof closeBtn.animate === "function") {
      secondaryAnimsRef.current.push(
        closeBtn.animate(
          [
            { opacity: parseOpacity(closeBtn), transform: "scale(1)" },
            { opacity: 0, transform: reducedMotion ? "scale(1)" : "scale(0.9)" },
          ],
          { duration: 140, easing: SCRIM_EASING, fill: "forwards" },
        ),
      );
    }

    if (peekTrigger && typeof peekTrigger.animate === "function") {
      secondaryAnimsRef.current.push(
        peekTrigger.animate(
          reducedMotion
            ? [{ opacity: parseOpacity(peekTrigger) }, { opacity: 0 }]
            : [
                { transform: "translate3d(0, 0, 0)", opacity: parseOpacity(peekTrigger) },
                { transform: "translate3d(0, 100%, 0)", opacity: 0 },
              ],
          { duration: 160, easing: SCRIM_EASING, fill: "forwards" },
        ),
      );
    }

    let finishedExit = false;
    const finishClose = () => {
      if (finishedExit) return;
      finishedExit = true;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      restoreHiddenSource();
      onClose();
    };

    setClosing(true);
    const exitAnim = activeAnimRef.current;
    if (
      exitAnim &&
      exitAnim.finished &&
      typeof exitAnim.finished.then === "function"
    ) {
      // Wait for WAAPI completion so slowed playback rates finish cleanly before unmount.
      exitAnim.finished.then(finishClose, () => {});
    } else if (exitAnim && "onfinish" in exitAnim) {
      exitAnim.onfinish = finishClose;
    } else {
      closeTimerRef.current = window.setTimeout(finishClose, exitMs);
    }
  };

  const ambientBackground = useMemo(
    () => (poster ? buildPosterAmbientBackground(poster.id) : ""),
    [poster?.id],
  );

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

  const renderActionButtons = (variant: "desktop" | "mobile") => {
    const isDesktop = variant === "desktop";
    const desktopSurfaceCls =
      "flex cursor-pointer items-center justify-center gap-1.5 rounded-full border backdrop-blur-2xl shadow-[0_6px_18px_rgba(0,0,0,0.22)] px-3 py-2 text-xs font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] whitespace-nowrap";
    const baseBtnCls = isDesktop
      ? `${desktopSurfaceCls} border-white/12 bg-[#0D0D0F]/84 text-[#F5F5F5] hoverable:hover:bg-[#17171B]/90 hoverable:hover:border-white/25`
      : "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-[#F5F5F5] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hoverable:hover:border-white/30 hoverable:hover:bg-white/10 active:scale-95";
    const iconSize = isDesktop ? 13 : 16;

    // Mobile: compact 4-across icon dock (Artist First prototype footer).
    // Same handlers as the desktop row below; desktop rendering is unchanged.
    if (!isDesktop) {
      const dockCellCls =
        "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-[11px] font-medium text-white/85 transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95";
      return (
        <div className="grid w-full grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              const wasSaved = saved;
              toggle(poster.id);
              if (!wasSaved) {
                play("chime");
              }
            }}
            className={`${dockCellCls} ${
              saved ? "border-[#FF6B6B] bg-[#FF6B6B]/20 text-[#FF8585]" : ""
            }`}
          >
            <Heart size={16} fill={saved ? "#FF8585" : "none"} />
            <span>{saved ? "Pinned" : "Pin"}</span>
          </button>

          <button type="button" onClick={() => setCollectionOpen(true)} className={dockCellCls}>
            <FolderPlus size={16} />
            <span>Collect</span>
          </button>

          <button type="button" onClick={() => setShareOpen(true)} className={dockCellCls}>
            <Share2 size={16} />
            <span>Share</span>
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label="More poster actions" className={dockCellCls}>
                <MoreHorizontal size={16} />
                <span>More</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="border-white/15 bg-[#1c1c1c] text-[#F5F5F5]"
            >
              {downloadSources.length > 0 && (
                <>
                  <DropdownMenuLabel className="text-sm text-white/55">Download</DropdownMenuLabel>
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
    }

    return (
      <div
        className={
          isDesktop
            ? "flex flex-wrap lg:grid lg:grid-cols-4 gap-2"
            : "grid w-full grid-cols-2 gap-2"
        }
      >
        <button
          type="button"
          onClick={() => {
            const wasSaved = saved;
            toggle(poster.id);
            if (!wasSaved) {
              play("chime");
            }
          }}
          className={
            isDesktop
              ? `${desktopSurfaceCls} ${
                  saved
                    ? "border-[#FF6B6B] bg-[#FF6B6B]/20 text-[#FF8585]"
                    : "border-white/12 bg-[#0D0D0F]/84 text-[#F5F5F5] hoverable:hover:bg-[#17171B]/90 hoverable:hover:border-white/25"
                }`
              : "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95"
          }
          style={
            isDesktop
              ? undefined
              : {
                  backgroundColor: saved ? "#FF6B6B" : "transparent",
                  color: saved ? "#121212" : "#F5F5F5",
                  border: `1px solid ${saved ? "#FF6B6B" : "rgba(255,255,255,0.15)"}`,
                }
          }
        >
          <Heart
            size={iconSize}
            fill={saved ? (isDesktop ? "#FF8585" : "#121212") : "none"}
          />
          <span>{saved ? "Pinned" : "Pin it"}</span>
        </button>

        <button
          type="button"
          onClick={() => setCollectionOpen(true)}
          className={baseBtnCls}
        >
          <FolderPlus size={iconSize} />
          <span>{isDesktop ? "Collect" : "Collection"}</span>
        </button>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className={baseBtnCls}
        >
          <Share2 size={iconSize} />
          <span>Share</span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="More poster actions"
              className={baseBtnCls}
            >
              <MoreHorizontal size={iconSize} />
              <span>More</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="border-white/15 bg-[#1c1c1c] text-[#F5F5F5]"
          >
            {downloadSources.length > 0 && (
              <>
                <DropdownMenuLabel className="text-sm text-white/55">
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
  };

  const effectiveAspect =
    posterAspect ??
    (!hasNavigatedInSessionRef.current && initialSourceRect && initialSourceRect.height > 0
      ? Math.max(0.45, Math.min(1.6, initialSourceRect.width / initialSourceRect.height))
      : 2 / 3);

  return (
    <div
      ref={lightboxRootRef}
      onClick={handleClose}
      className={`lightbox-root absolute inset-x-0 top-0 z-40 flex h-[100dvh] max-h-[100dvh] flex-col md:fixed md:inset-0 md:z-50 md:h-auto md:max-h-none md:items-center md:justify-center md:overflow-y-auto px-0 py-0 md:px-8 md:py-8 ${
        closing ? "bg-transparent pointer-events-none" : "bg-black md:bg-transparent pointer-events-auto"
      }`}
      style={{
        top: closingScrollTop !== null ? `${closingScrollTop}px` : undefined,
      }}
    >
      {/* Decoupled backdrop scrim so parent opacity never clips FLIP launch or double-dims return */}
      <div
        ref={scrimLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black md:bg-black/95"
      />

      {/* Poster palette dominant color + gaussian blur ambient backdrop */}
      <div
        ref={ambientLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute inset-0 scale-110 blur-[56px] md:blur-[88px] transform-gpu will-change-transform">
          <div
            key={poster.id}
            className="absolute inset-0 animate-in fade-in duration-300 ease-[var(--ease-out)]"
            style={{ background: ambientBackground }}
          />
        </div>
        <div className="absolute inset-0 scale-125 opacity-45 blur-[48px] md:blur-[72px] saturate-150 transform-gpu">
          <PosterImage
            key={`${poster.id}-ambient`}
            poster={poster}
            purpose="gallery"
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/75" />
      </div>

      <button
        ref={closeBtnRef}
        onClick={(e) => {
          e.stopPropagation();
          handleClose();
        }}
        aria-label="Close"
        className="absolute md:fixed right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-[#F5F5F5] backdrop-blur transition-transform duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/20 active:scale-90"
      >
        <X size={20} />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 grid min-h-0 flex-1 w-full overflow-visible pb-[76px] md:flex-none md:h-auto md:pb-0 max-w-6xl gap-6 md:grid-cols-[3fr_2fr]"
      >
        <div
          className="flex flex-col items-center justify-center w-full h-full md:h-auto px-4 py-3 md:p-0"
          onTouchStart={handlePosterTouchStart}
          onTouchMove={handlePosterTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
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
              key={poster.id}
              ref={stageFrameRef}
              style={{
                transformOrigin: "center center",
                aspectRatio: `${effectiveAspect}`,
                width: `min(100%, calc(var(--stage-max-h) * ${effectiveAspect}))`,
              }}
              className={`relative flex items-center justify-center [--stage-max-h:calc(100dvh-140px)] md:[--stage-max-h:85vh] max-h-[calc(100dvh-140px)] md:max-h-[85vh] rounded-2xl ${
                zoom ? "overflow-visible" : "overflow-hidden"
              } ${
                imageStatus !== "loaded" && !previewLoaded
                  ? "bg-white/[0.05] border border-white/5"
                  : "border border-transparent"
              }`}
            >
              {!zoom && imageStatus !== "error" && (
                <PosterImage
                  key={`${poster.id}-preview`}
                  ref={setPreviewRef}
                  poster={poster}
                  purpose="gallery"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full rounded-2xl object-contain"
                />
              )}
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
                className={`relative h-full w-full cursor-zoom-in rounded-2xl object-contain transition-[transform,opacity] duration-200 ease-[var(--ease-out)] ${
                  imageStatus === "loaded" ? "opacity-100" : "opacity-0"
                }`}
                style={zoom ? { transform: "scale(1.25)", cursor: "zoom-out" } : undefined}
              />
              {imageStatus === "loading" && !previewLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <div className="relative flex items-center justify-center">
                    <FilmReelIcon
                      className="w-14 h-14 text-[#FF6B6B]/80 animate-spin"
                      style={{ animationDuration: "3.5s" }}
                    />
                  </div>
                </div>
              )}
              {imageStatus === "error" && (
                <div
                  role="status"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center"
                >
                  <span className="text-sm text-white/60">This poster could not be loaded.</span>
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

        {/* Desktop details — Dual Float: smoked reading plate + standalone action pills */}
        <div
          ref={desktopDetailsRef}
          className="hidden md:flex md:flex-col md:justify-center md:gap-3 overflow-visible px-0 py-0"
        >
          <div className="rounded-2xl border border-white/12 bg-[#0D0D0F]/84 backdrop-blur-2xl shadow-[0_12px_28px_rgba(0,0,0,0.26)] p-6 flex flex-col gap-4">
            <div>
              <h2 className="text-3xl font-semibold leading-tight text-[#F5F5F5] lg:text-4xl font-heading">
                {poster.title}{" "}
                <span className="align-middle text-xl font-medium tabular-nums text-white/40 lg:text-2xl">
                  {poster.year}
                </span>
              </h2>
            </div>

            {/* Structured Details */}
            <div className="flex flex-col">
              {/* Genres */}
              {posterGenres && <MetaRow label="Genre">{posterGenres}</MetaRow>}

              {/* Artist Row */}
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                  Artist
                </span>
                <div className="text-sm text-[#F5F5F5]">
                  {poster.artists && poster.artists.length > 0 ? (
                    poster.artists.map((art, idx) => (
                      <span key={idx} className="inline-flex items-center flex-wrap">
                        {idx > 0 && <span className="mx-1 text-white/55">&</span>}
                        {isKnownArtistName(art.name) ? (
                          <Link
                            to="/artist/$slug"
                            params={{ slug: slugifyArtist(art.name) }}
                            preload="intent"
                            className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                          >
                            {art.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-white/65">{art.name || "Unknown"}</span>
                        )}
                      </span>
                    ))
                  ) : isKnownArtistName(poster.artist) ? (
                    <span className="inline-flex items-center flex-wrap">
                      <Link
                        to="/artist/$slug"
                        params={{ slug: slugifyArtist(poster.artist) }}
                        preload="intent"
                        className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                      >
                        {poster.artist}
                      </Link>
                    </span>
                  ) : (
                    <span className="font-medium text-white/65">
                      {(poster.artist as string | undefined)?.trim() || "Unknown"}
                    </span>
                  )}
                </div>
              </div>

              {/* Artist Social Row */}
              {artistSocials.length > 0 && (
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                    Artist Profile
                  </span>
                  <div className="text-sm text-[#F5F5F5] flex flex-wrap gap-x-3 gap-y-1">
                    {artistSocials.map((url, idx) => {
                      const displayLabel = socialLinkLabel(url, primaryArtistName);
                      return (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                        >
                          <span>{displayLabel}</span>
                          <ExternalLink size={11} className="inline-block align-[-1px] opacity-65" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Source Row */}
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                  Source
                </span>
                <div className="text-sm text-[#F5F5F5]">
                  {poster.sourceUrl ? (
                    <a
                      href={poster.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                    >
                      <span>{poster.source}</span>
                      <ExternalLink size={11} className="inline-block align-[-1px] opacity-65" />
                    </a>
                  ) : (
                    <span className="text-[#F5F5F5]">{poster.source}</span>
                  )}
                </div>
              </div>

              {/* Databases Row */}
              {(poster.imdbId || poster.tmdbId) && (
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                    View on
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {poster.imdbId && (
                      <a
                        href={`https://www.imdb.com/title/${poster.imdbId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#F5C518]/14 border border-[#F5C518]/30 px-2 py-0.5 text-[10px] font-semibold text-[#F5C518] hoverable:hover:bg-[#F5C518]/24 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
                      >
                        <ImdbIcon className="w-3 h-3 text-[#F5C518]" />
                        <span>IMDb</span>
                        <ExternalLink size={10} />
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
                        className="inline-flex items-center gap-1 rounded bg-[#01B4E4]/14 border border-[#01B4E4]/30 px-2 py-0.5 text-[10px] font-semibold text-[#4DD2FF] hoverable:hover:bg-[#01B4E4]/24 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
                      >
                        <TmdbIcon className="w-3 h-3" />
                        <span>TMDb</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Libraries Row */}
              {poster.libraryNames && poster.libraryNames.length > 0 && (
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                    Libraries
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {poster.libraryNames.map((lib) => (
                      <span
                        key={lib}
                        className="rounded bg-[#FF6B6B]/12 border border-[#FF6B6B]/30 px-2.5 py-0.5 text-[11px] font-medium text-[#FF8C8C]"
                      >
                        {lib}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {poster.note && (
              <p className="border-l-2 border-[#FF6B6B]/50 pl-3.5 italic text-sm text-white/75 leading-relaxed">
                "{poster.note}"
              </p>
            )}

            {(!poster.artist ||
              poster.artist.toLowerCase() === "unknown" ||
              !poster.source ||
              poster.source.toLowerCase() === "unknown") && (
              <p className="text-[11px] leading-relaxed text-white/55">
                Know the artist or source of this poster? Reach out via socials on the{" "}
                <Link
                  to="/about"
                  className="text-white/75 underline hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                >
                  About
                </Link>{" "}
                page so I can update the details!
              </p>
            )}
          </div>

          {renderActionButtons("desktop")}
        </div>
      </div>

      {/* Mobile details sheet (rounded-drawer) */}
      <div className="md:hidden" onClick={(e) => e.stopPropagation()}>
        <MobileViewportLock
          resetKey={`${poster.id}:${showDetails}`}
          unlocked={closingScrollTop !== null}
          savedScrollRef={savedMobileScrollRef}
        />
        {drawerEnv && (
        <RoundedDrawerProvider environment={drawerEnv}>
          <RoundedDrawer
            open={showDetails}
            onOpenChange={(next) => {
              if (next) setSheetPresent(true);
              setShowDetails(next);
            }}
            onOpenChangeComplete={(next) => {
              if (!next) setSheetPresent(false);
            }}
          >
            <RoundedDrawerTrigger
              ref={peekTriggerRef}
              className="pointer-events-auto absolute z-10 bg-[#1c1c1c] px-6 pt-3 text-left shadow-[0_-8px_30px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] active:scale-[0.99]"
              style={{
                left: "var(--rd-inset, 8px)",
                right: "var(--rd-inset, 8px)",
                bottom: "calc(100dvh - var(--rd-screen-bottom, 100dvh) + var(--rd-inset, 8px))",
                paddingBottom:
                  "calc(max(0px, var(--rd-screen-bottom, 100dvh) - var(--rd-inset, 8px) - var(--rd-visible-bottom, 100dvh) + env(safe-area-inset-bottom, 0px)) + 0.875rem)",
                borderRadius: `24px 24px ${peekBottomRadius}px ${peekBottomRadius}px`,
              }}
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/15" />
              <div className="flex w-full items-center justify-between">
                <div className="min-w-0 flex-1 pr-4">
                  <span className="text-sm font-semibold text-[#F5F5F5]">{poster.title}</span>
                  <span className="ml-2 text-xs text-white/55">{poster.year}</span>
                </div>
                <span className="flex items-center gap-1.5 text-sm text-white/55">
                  Details
                  <span className="text-xs text-[#FF6B6B]">▲</span>
                </span>
              </div>
            </RoundedDrawerTrigger>

            <RoundedDrawerContent
              ref={setDrawerRef}
              className="lightbox-details-sheet flex flex-col text-left"
              style={{
                height: "fit-content",
                maxHeight: "calc(var(--rd-screen-bottom, 100dvh) - var(--rd-inset, 8px) - 64px)",
              }}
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
                    {poster.title}{" "}
                    <span className="align-middle text-base font-medium tabular-nums text-white/40">
                      {poster.year}
                    </span>
                  </RoundedDrawerTitle>
                  <RoundedDrawerDescription className="sr-only">
                    {poster.title} ({poster.year}) details
                  </RoundedDrawerDescription>
                </div>
                <RoundedDrawerClose
                  aria-label="Close details"
                  className="flex shrink-0 items-center gap-1.5 self-start text-xs text-white/55 transition-colors duration-150 hover:text-white"
                >
                  <span>Close</span>
                  <span className="text-[10px] text-[#FF6B6B]">▼</span>
                </RoundedDrawerClose>
              </RoundedDrawerHeader>

              <RoundedDrawerBody className="min-h-0 flex-1 overflow-y-auto overscroll-contain text-left mb-[calc(max(24px,var(--rd-screen-bottom,100dvh)-var(--rd-inset,8px)-var(--rd-visible-bottom,100dvh)+env(safe-area-inset-bottom,0px))+4rem)]">
                  <div className="flex flex-col gap-4">
            {/* Structured Details Card */}
            <div className="flex flex-col">
              {/* Genres */}
              {posterGenres && <MetaRow label="Genre">{posterGenres}</MetaRow>}
              {/* Artist Row */}
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                  Artist
                </span>
                <div className="text-sm text-[#F5F5F5]">
                  {poster.artists && poster.artists.length > 0 ? (
                    poster.artists.map((art, idx) => (
                      <span key={idx} className="inline-flex items-center flex-wrap">
                        {idx > 0 && <span className="mx-1 text-white/55">&</span>}
                        {isKnownArtistName(art.name) ? (
                          <Link
                            to="/artist/$slug"
                            params={{ slug: slugifyArtist(art.name) }}
                            preload="intent"
                            className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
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
                        className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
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
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                    Artist Profile
                  </span>
                  <div className="text-sm text-[#F5F5F5] flex flex-wrap gap-x-3 gap-y-1">
                    {artistSocials.map((url, idx) => {
                      const displayLabel = socialLinkLabel(url, primaryArtistName);
                      return (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                        >
                          <span>{displayLabel}</span>
                          <ExternalLink size={11} className="inline-block align-[-1px] opacity-65" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Source Row */}
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                  Source
                </span>
                <div className="text-sm text-[#F5F5F5]">
                  {poster.sourceUrl ? (
                    <a
                      href={poster.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#F5F5F5] underline decoration-white/30 underline-offset-4 hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                    >
                      <span>{poster.source}</span>
                      <ExternalLink size={11} className="inline-block align-[-1px] opacity-65" />
                    </a>
                  ) : (
                    <span className="text-[#F5F5F5]">{poster.source}</span>
                  )}
                </div>
              </div>

              {/* Databases Row */}
              {(poster.imdbId || poster.tmdbId) && (
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                    View on
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {poster.imdbId && (
                      <a
                        href={`https://www.imdb.com/title/${poster.imdbId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#F5C518]/14 border border-[#F5C518]/30 px-2 py-0.5 text-[10px] font-semibold text-[#F5C518] hoverable:hover:bg-[#F5C518]/24 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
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
                        className="inline-flex items-center gap-1 rounded bg-[#01B4E4]/14 border border-[#01B4E4]/30 px-2 py-0.5 text-[10px] font-semibold text-[#4DD2FF] hoverable:hover:bg-[#01B4E4]/24 active:scale-95 transition-[transform,background-color] duration-150 ease-[var(--ease-out)]"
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
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-3 py-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-white/55">
                    Libraries
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {poster.libraryNames.map((lib) => (
                      <span
                        key={lib}
                        className="rounded bg-[#FF6B6B]/12 border border-[#FF6B6B]/30 px-2.5 py-0.5 text-[11px] font-medium text-[#FF8C8C]"
                      >
                        {lib}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {poster.note && (
              <p className="border-l-2 border-[#FF6B6B]/50 pl-3.5 italic text-sm text-white/75 leading-relaxed">
                "{poster.note}"
              </p>
            )}

            {(!poster.artist ||
              poster.artist.toLowerCase() === "unknown" ||
              !poster.source ||
              poster.source.toLowerCase() === "unknown") && (
              <p className="text-[11px] leading-relaxed text-white/55">
                Know the artist or source of this poster? Reach out via socials on the{" "}
                <Link
                  to="/about"
                  className="text-white/75 underline hoverable:hover:text-[#FF6B6B] transition-colors duration-150"
                >
                  About
                </Link>{" "}
                page so I can update the details!
              </p>
            )}

                  </div>
              </RoundedDrawerBody>
              <RoundedDrawerFooter className="lightbox-drawer-footer pt-3">
                {renderActionButtons("mobile")}
              </RoundedDrawerFooter>
            </RoundedDrawerContent>
          </RoundedDrawer>
        </RoundedDrawerProvider>
        )}
      </div>

      {/* ShareModal with exit animation. Portaled to body: the rounded drawer
          sits at z-50 outside the lightbox's stacking context (z-40), so the
          modal must not be nested inside it to paint above the sheet. */}
      {shareOpen &&
        createPortal(
          <ShareModal
            poster={poster}
            lockDocumentScroll={false}
            onClose={() => {
              setShareOpen(false);
              resyncDrawerGeometry();
              for (const delayMs of [120, 300, 550, 900]) {
                window.setTimeout(() => resyncDrawerGeometry(), delayMs);
              }
            }}
          />,
          document.body,
        )}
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
