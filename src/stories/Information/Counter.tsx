"use client";

import React, {
  forwardRef,
  useImperativeHandle,
  useState,
  useEffect,
  useRef,
  useCallback,
  type JSX,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Slot } from "@radix-ui/react-slot";
import { adjustColor, getNearestParentBackground } from "../../utils/Vinci";
import { useGlobalUIContext } from "../Layout/GlobalUIContext";

/* -------------------------------------------------------------------------- */
/* STRICT ENTERPRISE TYPES & MCP CONTEXT-INJECTION CONTRACTS                  */
/* -------------------------------------------------------------------------- */

/**
 * @type CounterDesignVariant
 * @description Supported enterprise architectural design variants governing surface depth, bevels, and borders.
 */
export type CounterDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type CounterShape
 * @description Geometric silhouette options controlling the counter's outer boundary and aspect ratio.
 */
export type CounterShape = "circle" | "pill" | "rounded" | "squircle" | "square" | "hexagon";

/**
 * @type CounterMode
 * @description Operational mode dictating how the counter mutates over user interaction or time.
 * - `'increment'`: Increases count by `step` on click (or imperative call).
 * - `'decrement'`: Decreases count by `step` on click (or imperative call).
 * - `'countdown'`: Automatically ticks downward by `step` every `intervalMs` toward `targetValue` (default `0`).
 * - `'stopwatch'`: Automatically ticks upward by `step` every `intervalMs` toward `targetValue` (if set).
 * - `'static'`: Read-only display badge that still animates whenever the controlled `value` prop changes.
 */
export type CounterMode = "increment" | "decrement" | "countdown" | "stopwatch" | "static";

/**
 * @type CounterFlipAxis
 * @description 3D rotation vector used during the dual-phase flip animation.
 * - `'diagonal'`: Signature `rotate3d(0, 1, 1, ...)` coin-tumble flip from the original CodePen.
 * - `'horizontal'`: Classic Y-axis card spin (`rotate3d(0, 1, 0, ...)`).
 * - `'vertical'`: Mechanical split-flap X-axis spin (`rotate3d(1, 0, 0, ...)`).
 */
export type CounterFlipAxis = "diagonal" | "horizontal" | "vertical";

/**
 * @type CounterTimerClickAction
 * @description Determines what happens when a user clicks the counter while operating in `'countdown'` or `'stopwatch'` mode.
 */
export type CounterTimerClickAction = "toggle" | "reset" | "step" | "none";

/**
 * @interface CounterHandle
 * @description Imperative ref API exposed by `Counter` for programmatic control in forms, games, and timers.
 */
export interface CounterHandle {
  /** Returns the current numeric counter value. */
  getValue: () => number;
  /** Sets the counter to an explicit numeric value and optionally triggers the 3D flip animation. */
  setValue: (nextValue: number, animate?: boolean) => void;
  /** Increments the current count by `step` (respecting `max`). */
  increment: () => void;
  /** Decrements the current count by `step` (respecting `min`). */
  decrement: () => void;
  /** Resets the counter back to `defaultValue` (or `value` if controlled) and restarts if `autoStart` is true. */
  reset: () => void;
  /** Starts or resumes automatic ticking in `'countdown'` or `'stopwatch'` mode. */
  start: () => void;
  /** Pauses automatic ticking in `'countdown'` or `'stopwatch'` mode. */
  pause: () => void;
  /** Returns whether the internal timer is currently running. */
  isRunning: () => boolean;
}

/**
 * @interface CounterSubComponentProps
 * @description Shared props contract for composite `Counter` subcomponents (`CounterLabel`, `CounterGroup`).
 */
export interface CounterSubComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Delegates element rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface CounterProps
 * @description Master prop contract for the reusable 3D Flipping `Counter` component.
 * Every prop includes rich JSDoc context to guarantee deterministic downstream MCP context-injection.
 */
export interface CounterProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onChange" | "prefix"> {
  /** Controlled numeric value. Whenever this prop changes, the counter smoothly flips to reveal the updated value. */
  value?: number;
  /** Initial numeric starting value when operating in uncontrolled mode (e.g., `0` for click counters or `10` for countdowns). @default 0 */
  defaultValue?: number;
  /** Operational behavior mode (`'increment'`, `'decrement'`, `'countdown'`, `'stopwatch'`, or `'static'`). @default 'increment' */
  mode?: CounterMode;
  /** Numeric delta applied per click or timer tick. @default 1 */
  step?: number;
  /** Minimum allowable numeric floor. Clamps decrements and countdowns when specified. */
  min?: number;
  /** Maximum allowable numeric ceiling. Clamps increments when specified (distinct from `overflowThreshold` which caps display text). */
  max?: number;
  /** Display threshold above which the rendered badge shows `${overflowThreshold}${overflowSuffix}` (e.g., `25+` while continuing to track true count). */
  overflowThreshold?: number;
  /** Suffix appended when the numeric value exceeds `overflowThreshold`. @default '+' */
  overflowSuffix?: string;
  /** Optional string or ReactNode prepended directly before the formatted count (e.g., `'$'`, `'#'`). */
  prefix?: ReactNode;
  /** Optional string or ReactNode appended directly after the formatted count (e.g., `'s'`, `'%'`). */
  suffix?: ReactNode;
  /** Optional placeholder character/node displayed prior to the first interaction or mount when desired (e.g., `'?'`). */
  initialPlaceholder?: ReactNode;

  // --- COUNTDOWN & STOPWATCH TIMER ENGINE ---
  /** Automatically starts ticking on mount when `mode` is `'countdown'` or `'stopwatch'`. @default true */
  autoStart?: boolean;
  /** Tick interval duration in milliseconds for `'countdown'` and `'stopwatch'` modes. @default 1000 */
  intervalMs?: number;
  /** Target terminal value at which `'countdown'` (default `0`) or `'stopwatch'` stops and fires `onComplete`. @default 0 */
  targetValue?: number;
  /** Automatically loops back to `defaultValue` and continues ticking after reaching `targetValue`. @default false */
  loop?: boolean;
  /** Action performed when clicking the counter in `'countdown'` or `'stopwatch'` mode (`'toggle'`, `'reset'`, `'step'`, or `'none'`). @default 'toggle' */
  timerClickAction?: CounterTimerClickAction;

  // --- INTERACTION & LIFECYCLE CALLBACKS ---
  /** Enables pointer click and keyboard (`Enter`/`Space`) activation on the counter surface. @default true */
  interactive?: boolean;
  /** Disables user interaction and dims the counter with accessible `aria-disabled` semantics. @default false */
  disabled?: boolean;
  /** Callback fired whenever the counter value changes via click, timer tick, or imperative call. */
  onChange?: (nextValue: number, previousValue: number) => void;
  /** Callback fired on each automatic interval tick in `'countdown'` or `'stopwatch'` mode. */
  onTick?: (currentValue: number) => void;
  /** Callback fired when `'countdown'` or `'stopwatch'` reaches `targetValue` (or when `max`/`min` boundary is hit). */
  onComplete?: (finalValue: number) => void;
  /** Custom formatter converting the numeric count into a display string or ReactNode (e.g., zero-padding `'09'` or `'01:30'`). */
  formatValue?: (value: number) => ReactNode;
  /** Custom formatter generating the native `title` tooltip string (e.g., ``(n) => `You have ${n} new messages` ``). */
  tooltipFormatter?: (value: number, isRunning: boolean) => string;

  // --- 3D FLIP KINETICS & ANIMATION ---
  /** Enables the 3D rotational flip animation when the count updates. Set to `false` for instant updates. @default true */
  flipAnimation?: boolean;
  /** Duration in milliseconds of each half-rotation (`spin-off` and `spin-on`). Total flip duration is `flipSpeed * 2`. @default 250 */
  flipSpeed?: number;
  /** Axis vector used for the 3D flip (`'diagonal'`, `'horizontal'`, or `'vertical'`). @default 'diagonal' */
  flipAxis?: CounterFlipAxis;
  /** Animates the initial value entrance when the component first mounts. @default false */
  animateOnMount?: boolean;
  /** Optional peak accent color flashed at the `180deg` apex of `spin-off` (defaults to a brightened shade of the surface/accent). */
  flipPeakColor?: string;
  /** Optional shadow/inversion color flashed at the start of `spin-on` (defaults to a darkened shade of the surface/accent). */
  flipMidColor?: string;

  // --- SHAPE, DIMENSIONS & TYPOGRAPHY ---
  /** Geometric shape of the counter badge (`'circle'`, `'pill'`, `'rounded'`, `'squircle'`, `'square'`, `'hexagon'`). @default 'circle' */
  shape?: CounterShape;
  /** Explicit CSS width of the counter (e.g., `'96px'`, `'6rem'`, `110`). Defaults to responsive `'clamp(4.25rem, 10vw, 6.5rem)'`. */
  width?: string | number;
  /** Explicit CSS height of the counter (e.g., `'96px'`, `'6rem'`, `110`). Defaults to matching `width` (or `'clamp(4.25rem, 10vw, 6.5rem)'`). */
  height?: string | number;
  /** Optional explicit CSS `font-size` override for the counter digits (scales automatically with dimensions when omitted). */
  fontSize?: string | number;
  /** Custom CSS `font-family` string applied to the counter digits and label. @default '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif' */
  fontFamily?: string;
  /** Optional caption or status label rendered neatly beneath the counter when provided. */
  label?: ReactNode;

  // --- MULTI-VARIANT DESIGN, THEME & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: CounterDesignVariant;
  /** Enables a realistic glossy translucent frosted glass aesthetic with specular rim highlights and subtle grain. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` string overriding the default variant drop shadow. */
  dropShadow?: string;
  /** Forces dark mode rendering independent of global UI context. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent colors overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Explicit counter surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit counter surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit digit and foreground text color override for light mode contexts. */
  textColor?: string;
  /** Explicit digit and foreground text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 8 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting direction dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Delegates rendering of the interactive counter element to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/* -------------------------------------------------------------------------- */
/* INTERNAL UTILITIES                                                         */
/* -------------------------------------------------------------------------- */

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E")`;

const getReadableForeground = (bg: string, fallback: string): string => {
  const trimmed = bg.trim();
  let r = 0;
  let g = 0;
  let b = 0;

  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else {
      return fallback;
    }
  } else if (trimmed.startsWith("rgb")) {
    const nums = trimmed.match(/\d+/g);
    if (!nums || nums.length < 3) return fallback;
    r = Number(nums[0]);
    g = Number(nums[1]);
    b = Number(nums[2]);
  } else {
    return fallback;
  }

  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 155 ? "#0f172a" : "#f8fafc";
};

const safeAdjust = (color: string, delta: number, fallback: string): string => {
  try {
    if (color.startsWith("#") || color.startsWith("rgb")) {
      return adjustColor(color, delta);
    }
    return fallback;
  } catch {
    return fallback;
  }
};

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENTS                                                    */
/* -------------------------------------------------------------------------- */

/**
 * @component CounterGroup
 * @description Composite flex wrapper for pairing `Counter` with `CounterLabel` or external playback controls.
 */
export const CounterGroup = forwardRef<HTMLDivElement, CounterSubComponentProps>(
  ({ asChild = false, className = "", ...props }, ref) => {
    const Comp = asChild ? Slot : "div";
    return <Comp ref={ref} className={`mito-cnt-group ${className}`.trim()} {...props} />;
  }
);
CounterGroup.displayName = "CounterGroup";

/**
 * @component CounterLabel
 * @description Composite caption primitive rendered below or beside a `Counter` badge.
 */
export const CounterLabel = forwardRef<HTMLDivElement, CounterSubComponentProps>(
  ({ asChild = false, className = "", ...props }, ref) => {
    const Comp = asChild ? Slot : "div";
    return <Comp ref={ref} className={`mito-cnt-label ${className}`.trim()} {...props} />;
  }
);
CounterLabel.displayName = "CounterLabel";

/* -------------------------------------------------------------------------- */
/* MASTER FLIPPING COUNTER COMPONENT                                          */
/* -------------------------------------------------------------------------- */

const CounterBase = forwardRef<CounterHandle, CounterProps>(
  (
    {
      value: controlledValue,
      defaultValue,
      mode = "increment",
      step = 1,
      min,
      max,
      overflowThreshold,
      overflowSuffix = "+",
      prefix,
      suffix,
      initialPlaceholder,
      autoStart = true,
      intervalMs = 1000,
      targetValue = 0,
      loop = false,
      timerClickAction = "toggle",
      interactive = true,
      disabled = false,
      onChange,
      onTick,
      onComplete,
      formatValue,
      tooltipFormatter,
      flipAnimation = true,
      flipSpeed = 250,
      flipAxis = "diagonal",
      animateOnMount = false,
      flipPeakColor,
      flipMidColor,
      shape = "circle",
      width,
      height,
      fontSize,
      fontFamily = '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif',
      label,
      design = "material",
      trueGlass = false,
      dropShadow,
      darkMode = false,
      darkModeColors,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation = 8,
      neuIntensity = 1,
      lightSource = "top-left",
      asChild = false,
      className = "",
      style,
      onClick,
      onKeyDown,
      title: htmlTitle,
      ...props
    },
    ref
  ): JSX.Element => {
    const isTimerMode = mode === "countdown" || mode === "stopwatch";
    const resolvedInitial =
      defaultValue !== undefined ? defaultValue : mode === "countdown" ? 10 : 0;

    const initialNumeric = controlledValue !== undefined ? controlledValue : resolvedInitial;

    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const midFlipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const endFlipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevControlledRef = useRef<number>(initialNumeric);

    const [internalCount, setInternalCount] = useState<number>(initialNumeric);
    const [displayedCount, setDisplayedCount] = useState<number>(initialNumeric);
    const [hasInteracted, setHasInteracted] = useState<boolean>(
      initialPlaceholder === undefined
    );
    const [isAnimating, setIsAnimating] = useState<boolean>(false);
    const [animCycle, setAnimCycle] = useState<number>(0);
    const [isRunning, setIsRunning] = useState<boolean>(isTimerMode && autoStart && !disabled);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const liveCount = controlledValue !== undefined ? controlledValue : internalCount;
    const liveCountRef = useRef<number>(liveCount);
    liveCountRef.current = liveCount;

    const clampValue = useCallback(
      (n: number): number => {
        let res = n;
        if (min !== undefined) res = Math.max(min, res);
        if (max !== undefined) res = Math.min(max, res);
        return res;
      },
      [min, max]
    );

    const clearFlipTimers = useCallback(() => {
      if (midFlipTimerRef.current) {
        clearTimeout(midFlipTimerRef.current);
        midFlipTimerRef.current = null;
      }
      if (endFlipTimerRef.current) {
        clearTimeout(endFlipTimerRef.current);
        endFlipTimerRef.current = null;
      }
    }, []);

    // Orchestrates the 2-phase CodePen flip: spin-off (0 -> 180deg), swap text at apex, spin-on (180 -> 360deg)
    const runFlipTransition = useCallback(
      (nextVal: number, animate = flipAnimation) => {
        setHasInteracted(true);
        clearFlipTimers();

        if (!animate || flipSpeed <= 0) {
          setIsAnimating(false);
          setDisplayedCount(nextVal);
          return;
        }

        setIsAnimating(false);
        const trigger = () => {
          setAnimCycle((c) => c + 1);
          setIsAnimating(true);

          midFlipTimerRef.current = setTimeout(() => {
            setDisplayedCount(nextVal);
          }, flipSpeed);

          endFlipTimerRef.current = setTimeout(() => {
            setIsAnimating(false);
          }, flipSpeed * 2);
        };

        if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
          window.requestAnimationFrame(trigger);
        } else {
          trigger();
        }
      },
      [flipAnimation, flipSpeed, clearFlipTimers]
    );

    // Optional mount flip
    useEffect(() => {
      if (animateOnMount) {
        runFlipTransition(liveCountRef.current, true);
      }
      return () => clearFlipTimers();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync controlled `value` prop changes with 3D flip animation
    useEffect(() => {
      if (controlledValue !== undefined && controlledValue !== prevControlledRef.current) {
        prevControlledRef.current = controlledValue;
        runFlipTransition(controlledValue, flipAnimation);
      }
    }, [controlledValue, flipAnimation, runFlipTransition]);

    const commitCountUpdate = useCallback(
      (rawNext: number, animate = flipAnimation): number => {
        const prev = liveCountRef.current;
        const clamped = clampValue(rawNext);

        if (clamped === prev && hasInteracted) {
          return clamped;
        }

        if (controlledValue === undefined) {
          setInternalCount(clamped);
        }
        liveCountRef.current = clamped;
        runFlipTransition(clamped, animate);
        onChange?.(clamped, prev);

        if (
          (max !== undefined && clamped === max && prev < max) ||
          (min !== undefined && clamped === min && prev > min)
        ) {
          onComplete?.(clamped);
        }

        return clamped;
      },
      [
        clampValue,
        controlledValue,
        flipAnimation,
        hasInteracted,
        max,
        min,
        onChange,
        onComplete,
        runFlipTransition,
      ]
    );

    // Autonomous Countdown / Stopwatch Interval Engine
    useEffect(() => {
      if (!isTimerMode || !isRunning || disabled) return;

      const timer = setInterval(() => {
        const current = liveCountRef.current;

        if (mode === "countdown") {
          if (current <= targetValue) {
            if (loop) {
              const resetVal = clampValue(resolvedInitial);
              commitCountUpdate(resetVal, flipAnimation);
              onTick?.(resetVal);
            } else {
              setIsRunning(false);
            }
            return;
          }

          const next = Math.max(targetValue, clampValue(current - step));
          commitCountUpdate(next, flipAnimation);
          onTick?.(next);

          if (next <= targetValue) {
            onComplete?.(next);
            if (!loop) setIsRunning(false);
          }
        } else if (mode === "stopwatch") {
          const hasCeiling = targetValue !== 0 && targetValue > resolvedInitial;
          if (hasCeiling && current >= targetValue) {
            if (loop) {
              const resetVal = clampValue(resolvedInitial);
              commitCountUpdate(resetVal, flipAnimation);
              onTick?.(resetVal);
            } else {
              setIsRunning(false);
            }
            return;
          }

          const rawNext = current + step;
          const next = hasCeiling ? Math.min(targetValue, clampValue(rawNext)) : clampValue(rawNext);
          commitCountUpdate(next, flipAnimation);
          onTick?.(next);

          if (hasCeiling && next >= targetValue) {
            onComplete?.(next);
            if (!loop) setIsRunning(false);
          }
        }
      }, Math.max(100, intervalMs));

      return () => clearInterval(timer);
    }, [
      isTimerMode,
      isRunning,
      disabled,
      mode,
      targetValue,
      loop,
      resolvedInitial,
      clampValue,
      commitCountUpdate,
      flipAnimation,
      step,
      intervalMs,
      onTick,
      onComplete,
    ]);

    const handleReset = useCallback(() => {
      const resetTarget = clampValue(
        controlledValue !== undefined ? controlledValue : resolvedInitial
      );
      if (controlledValue === undefined) {
        setInternalCount(resetTarget);
      }
      liveCountRef.current = resetTarget;
      runFlipTransition(resetTarget, flipAnimation);
      if (isTimerMode) {
        setIsRunning(autoStart);
      }
    }, [
      clampValue,
      controlledValue,
      resolvedInitial,
      runFlipTransition,
      flipAnimation,
      isTimerMode,
      autoStart,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        getValue: () => liveCountRef.current,
        setValue: (nextValue: number, animate = flipAnimation) => {
          commitCountUpdate(nextValue, animate);
        },
        increment: () => {
          commitCountUpdate(liveCountRef.current + step, flipAnimation);
        },
        decrement: () => {
          commitCountUpdate(liveCountRef.current - step, flipAnimation);
        },
        reset: handleReset,
        start: () => {
          if (isTimerMode) setIsRunning(true);
        },
        pause: () => setIsRunning(false),
        isRunning: () => isRunning,
      }),
      [commitCountUpdate, flipAnimation, handleReset, isRunning, isTimerMode, step]
    );

    const isClickable =
      !disabled &&
      interactive &&
      mode !== "static" &&
      !(isTimerMode && timerClickAction === "none");

    const triggerActivation = () => {
      if (!isClickable) return;

      if (mode === "increment") {
        commitCountUpdate(liveCountRef.current + step, flipAnimation);
      } else if (mode === "decrement") {
        commitCountUpdate(liveCountRef.current - step, flipAnimation);
      } else if (isTimerMode) {
        if (timerClickAction === "toggle") {
          setIsRunning((prev) => !prev);
        } else if (timerClickAction === "reset") {
          handleReset();
        } else if (timerClickAction === "step") {
          const delta = mode === "countdown" ? -step : step;
          commitCountUpdate(liveCountRef.current + delta, flipAnimation);
        }
      }
    };

    // Theme & Parent-Aware Neumorphic / Skeuomorphic Surface Calibration (-22/+22 Mito UI standard)
    const globalContext = useGlobalUIContext();
    const resolvedBrandAccent = darkMode
      ? darkModeColors?.dark ||
        darkModeColors?.light ||
        globalContext.themeColors?.dark ||
        "#8b0000"
      : darkModeColors?.light || globalContext.themeColors?.light || "#8b0000";

    const is3DAmbient = design === "neumorphic" || design === "skeuomorphic";
    const isOutline = design === "outline";

    const fallbackSurface = is3DAmbient
      ? darkMode
        ? "#181a20"
        : "#e6ebf2"
      : isOutline
        ? darkMode
          ? "#111318"
          : "#ffffff"
        : resolvedBrandAccent;

    const resolvedBg = darkMode
      ? darkBackgroundColor || backgroundColor || fallbackSurface
      : backgroundColor || fallbackSurface;

    const defaultFg =
      is3DAmbient || isOutline
        ? darkMode
          ? "#f8fafc"
          : "#0f172a"
        : getReadableForeground(resolvedBg, "#f5f5f5");

    const resolvedText = darkMode
      ? darkTextColor || textColor || defaultFg
      : textColor || defaultFg;

    useEffect(() => {
      if (is3DAmbient && wrapperRef.current) {
        const explicitBg = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
        const envBg =
          explicitBg ||
          (typeof document !== "undefined"
            ? getNearestParentBackground(wrapperRef.current.parentElement || document.body)
            : resolvedBg) ||
          resolvedBg;

        const x = lightSource.includes("left") ? elevation : -elevation;
        const y = lightSource.includes("top") ? elevation : -elevation;
        const blur = elevation * 2;

        setNeuVars({
          "--mito-cnt-env-bg": envBg,
          "--mito-cnt-shadow-dark": adjustColor(envBg, -22 * neuIntensity),
          "--mito-cnt-shadow-light": adjustColor(envBg, 22 * neuIntensity),
          "--mito-cnt-x": `${x}px`,
          "--mito-cnt-y": `${y}px`,
          "--mito-cnt-blur": `${blur}px`,
        } as CSSProperties);
      } else {
        setNeuVars({});
      }
    }, [
      is3DAmbient,
      elevation,
      lightSource,
      neuIntensity,
      backgroundColor,
      darkBackgroundColor,
      darkMode,
      resolvedBg,
    ]);

    const activeSurfaceForFlip =
      (neuVars as Record<string, string>)["--mito-cnt-env-bg"] || resolvedBg;

    const resolvedPeakColor =
      flipPeakColor || safeAdjust(activeSurfaceForFlip, 36, "#dc2626");
    const resolvedMidColor =
      flipMidColor || safeAdjust(activeSurfaceForFlip, -42, "#09090b");

    const resolvedW =
      width !== undefined
        ? typeof width === "number"
          ? `${width}px`
          : width
        : shape === "pill"
          ? "clamp(6rem, 14vw, 8.5rem)"
          : "clamp(4.5rem, 10vw, 6.5rem)";

    const resolvedH =
      height !== undefined
        ? typeof height === "number"
          ? `${height}px`
          : height
        : width !== undefined && shape !== "pill"
          ? resolvedW
          : "clamp(4.5rem, 10vw, 6.5rem)";

    const resolvedFontSize =
      fontSize !== undefined
        ? typeof fontSize === "number"
          ? `${fontSize}px`
          : fontSize
        : `calc(${resolvedH} * 0.38)`;

    const axisVector =
      flipAxis === "horizontal"
        ? "0, 1, 0"
        : flipAxis === "vertical"
          ? "1, 0, 0"
          : "0, 1, 1";

    const formattedDisplay: ReactNode = !hasInteracted && initialPlaceholder !== undefined
      ? initialPlaceholder
      : formatValue
        ? formatValue(displayedCount)
        : overflowThreshold !== undefined && displayedCount > overflowThreshold
          ? `${overflowThreshold}${overflowSuffix}`
          : displayedCount;

    const computedTitle =
      htmlTitle ??
      (tooltipFormatter
        ? tooltipFormatter(liveCount, isRunning)
        : isTimerMode
          ? `${mode === "countdown" ? "Countdown" : "Timer"}: ${liveCount}${
              timerClickAction === "toggle"
                ? isRunning
                  ? " (Click to pause)"
                  : " (Click to resume)"
                : ""
            }`
          : `Count: ${liveCount}`);

    const cssVars = {
      "--mito-cnt-w": resolvedW,
      "--mito-cnt-h": resolvedH,
      "--mito-cnt-fs": resolvedFontSize,
      "--mito-cnt-font": fontFamily,
      "--mito-cnt-bg": resolvedBg,
      "--mito-cnt-text": resolvedText,
      "--mito-cnt-accent": resolvedBrandAccent,
      "--mito-cnt-peak": resolvedPeakColor,
      "--mito-cnt-mid": resolvedMidColor,
      "--mito-cnt-speed": `${flipSpeed}ms`,
      "--mito-cnt-axis": axisVector,
      "--mito-cnt-border": darkMode
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(15, 23, 42, 0.14)",
      "--mito-cnt-glass-bg": darkMode
        ? "rgba(255, 255, 255, 0.06)"
        : "rgba(255, 255, 255, 0.22)",
      "--mito-cnt-glass-border": darkMode
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(255, 255, 255, 0.55)",
      ...(dropShadow ? { "--mito-cnt-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const BadgeComp = asChild ? Slot : "div";

    return (
      <div
        ref={wrapperRef}
        className={`mito-cnt-host ${darkMode ? "mito-cnt-dark" : ""}`.trim()}
        style={cssVars}
      >
        <style
          dangerouslySetInnerHTML={{
            __html: `
          .mito-cnt-host, .mito-cnt-host *, .mito-cnt-host *::before, .mito-cnt-host *::after {
            box-sizing: border-box;
          }
          .mito-cnt-host {
            display: inline-flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 0.65rem;
            perspective: 900px;
            font-family: var(--mito-cnt-font);
          }
          .mito-cnt-group {
            display: inline-flex;
            flex-direction: column;
            align-items: center;
            gap: 0.65rem;
          }
          .mito-cnt-label {
            font-size: 0.8rem;
            font-weight: 600;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--mito-cnt-text);
            opacity: 0.78;
            text-align: center;
          }

          /* --------------------------------------------- */
          /* CORE 3D FLIPPING BADGE                        */
          /* --------------------------------------------- */
          .mito-cnt-badge {
            position: relative;
            width: var(--mito-cnt-w);
            height: var(--mito-cnt-h);
            font-size: var(--mito-cnt-fs);
            font-weight: 700;
            line-height: 1;
            letter-spacing: -0.02em;
            font-variant-numeric: tabular-nums;
            color: var(--mito-cnt-text);
            background-color: var(--mito-cnt-bg);
            display: inline-grid;
            place-content: center;
            padding: 0 0.45em;
            user-select: none;
            -webkit-user-select: none;
            -webkit-tap-highlight-color: transparent;
            transform-style: preserve-3d;
            will-change: transform, background-color;
            transition: transform 35ms ease-out, box-shadow 0.25s ease, border-color 0.25s ease;
            overflow: hidden;
            isolation: isolate;
          }

          .mito-cnt-badge.is-clickable {
            cursor: pointer;
          }
          .mito-cnt-badge.is-clickable:active:not(.is-animating) {
            transform: scale(0.965);
          }
          .mito-cnt-badge.is-disabled {
            opacity: 0.48;
            cursor: not-allowed;
          }
          .mito-cnt-badge:focus-visible {
            outline: 2px solid var(--mito-cnt-accent);
            outline-offset: 4px;
          }

          /* --------------------------------------------- */
          /* GEOMETRIC SHAPES                              */
          /* --------------------------------------------- */
          .mito-cnt-shape-circle {
            border-radius: 9999px;
          }
          .mito-cnt-shape-pill {
            border-radius: 9999px;
            padding: 0 0.85em;
          }
          .mito-cnt-shape-rounded {
            border-radius: 20px;
          }
          .mito-cnt-shape-squircle {
            border-radius: 30%;
          }
          .mito-cnt-shape-square {
            border-radius: 6px;
          }
          .mito-cnt-shape-hexagon {
            border-radius: 0;
            clip-path: polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%);
          }

          /* --------------------------------------------- */
          /* MULTI-VARIANT ARCHITECTURAL SURFACES          */
          /* --------------------------------------------- */
          .mito-cnt-design-material {
            box-shadow: var(
              --mito-cnt-custom-shadow,
              0 12px 28px rgba(0, 0, 0, 0.18),
              0 4px 10px rgba(0, 0, 0, 0.1)
            );
          }
          .mito-cnt-dark .mito-cnt-design-material {
            box-shadow: var(
              --mito-cnt-custom-shadow,
              0 16px 34px rgba(0, 0, 0, 0.55),
              0 4px 12px rgba(0, 0, 0, 0.35)
            );
          }

          .mito-cnt-design-outline {
            border: 2px solid var(--mito-cnt-accent);
            box-shadow: var(--mito-cnt-custom-shadow, none);
          }

          .mito-cnt-design-neumorphic {
            background-color: var(--mito-cnt-env-bg, var(--mito-cnt-bg));
            background-image: linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.16) 0%,
              transparent 52%,
              rgba(0, 0, 0, 0.05) 100%
            );
            border: 1px solid rgba(255, 255, 255, 0.22);
            box-shadow: var(
              --mito-cnt-custom-shadow,
              var(--mito-cnt-x, 8px) var(--mito-cnt-y, 8px) var(--mito-cnt-blur, 16px) var(--mito-cnt-shadow-dark, rgba(0, 0, 0, 0.2)),
              calc(var(--mito-cnt-x, 8px) * -1) calc(var(--mito-cnt-y, 8px) * -1) var(--mito-cnt-blur, 16px) var(--mito-cnt-shadow-light, rgba(255, 255, 255, 0.78)),
              inset 1px 1px 2px rgba(255, 255, 255, 0.32)
            );
          }
          .mito-cnt-dark .mito-cnt-design-neumorphic {
            background-image: linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.05) 0%,
              transparent 52%,
              rgba(0, 0, 0, 0.22) 100%
            );
            border: 1px solid rgba(255, 255, 255, 0.06);
          }

          .mito-cnt-design-skeuomorphic {
            background-color: var(--mito-cnt-env-bg, var(--mito-cnt-bg));
            background-image: linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.48) 0%,
              rgba(255, 255, 255, 0.14) 22%,
              rgba(0, 0, 0, 0.02) 70%,
              rgba(0, 0, 0, 0.16) 100%
            );
            border: 1px solid rgba(0, 0, 0, 0.22);
            border-top: 1px solid rgba(255, 255, 255, 0.85);
            box-shadow: var(
              --mito-cnt-custom-shadow,
              inset 0 2px 2px rgba(255, 255, 255, 0.82),
              inset 0 -2px 4px rgba(0, 0, 0, 0.12),
              0 14px 28px rgba(0, 0, 0, 0.24),
              0 4px 10px rgba(0, 0, 0, 0.14)
            );
          }
          .mito-cnt-dark .mito-cnt-design-skeuomorphic {
            background-image: linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.15) 0%,
              rgba(255, 255, 255, 0.03) 24%,
              rgba(0, 0, 0, 0.25) 70%,
              rgba(0, 0, 0, 0.5) 100%
            );
            border: 1px solid rgba(0, 0, 0, 0.65);
            border-top: 1px solid rgba(255, 255, 255, 0.18);
            box-shadow: var(
              --mito-cnt-custom-shadow,
              inset 0 1px 1px rgba(255, 255, 255, 0.2),
              inset 0 -2px 5px rgba(0, 0, 0, 0.48),
              0 18px 36px rgba(0, 0, 0, 0.65)
            );
          }

          /* --------------------------------------------- */
          /* REALISTIC GLOSSY TRUEGLASS AESTHETIC          */
          /* --------------------------------------------- */
          .mito-cnt-badge.mito-cnt-glass {
            background: linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.34) 0%,
              var(--mito-cnt-glass-bg) 55%,
              rgba(255, 255, 255, 0.1) 100%
            ) !important;
            backdrop-filter: blur(22px) saturate(1.75);
            -webkit-backdrop-filter: blur(22px) saturate(1.75);
            border: 1px solid var(--mito-cnt-glass-border) !important;
            box-shadow: var(
              --mito-cnt-custom-shadow,
              0 18px 38px rgba(0, 0, 0, 0.18),
              inset 0 1.5px 1px rgba(255, 255, 255, 0.65),
              inset 0 -1px 2px rgba(0, 0, 0, 0.08)
            ) !important;
          }
          .mito-cnt-dark .mito-cnt-badge.mito-cnt-glass {
            background: linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.12) 0%,
              var(--mito-cnt-glass-bg) 55%,
              rgba(255, 255, 255, 0.02) 100%
            ) !important;
            box-shadow: var(
              --mito-cnt-custom-shadow,
              0 22px 46px rgba(0, 0, 0, 0.5),
              inset 0 1px 1px rgba(255, 255, 255, 0.22),
              inset 0 -1px 2px rgba(0, 0, 0, 0.35)
            ) !important;
          }
          .mito-cnt-sheen {
            position: absolute;
            inset: 0;
            pointer-events: none;
            background: radial-gradient(
              90% 65% at 30% 12%,
              rgba(255, 255, 255, 0.36) 0%,
              transparent 65%
            );
            z-index: 1;
          }
          .mito-cnt-dark .mito-cnt-sheen {
            background: radial-gradient(
              90% 65% at 30% 12%,
              rgba(255, 255, 255, 0.14) 0%,
              transparent 65%
            );
          }
          .mito-cnt-noise {
            position: absolute;
            inset: 0;
            pointer-events: none;
            background: ${NOISE_SVG};
            mix-blend-mode: overlay;
            z-index: 1;
          }

          /* Value Content Layer */
          .mito-cnt-value {
            position: relative;
            z-index: 2;
            display: inline-flex;
            align-items: baseline;
            justify-content: center;
            gap: 0.06em;
            white-space: nowrap;
          }
          .mito-cnt-affix {
            font-size: 0.58em;
            font-weight: 600;
            opacity: 0.82;
          }

          /* --------------------------------------------- */
          /* 2-PHASE ROTATE3D FLIP KEYFRAMES (CODEPEN)     */
          /* --------------------------------------------- */
          .mito-cnt-badge.is-animating {
            animation:
              mitoCntSpinOff var(--mito-cnt-speed) ease-in forwards,
              mitoCntSpinOn var(--mito-cnt-speed) var(--mito-cnt-speed) ease-out forwards;
          }

          @keyframes mitoCntSpinOff {
            0% {
              transform: rotate3d(var(--mito-cnt-axis), 0deg);
            }
            100% {
              transform: rotate3d(var(--mito-cnt-axis), 180deg);
              background-color: var(--mito-cnt-peak);
            }
          }

          @keyframes mitoCntSpinOn {
            0% {
              transform: rotate3d(var(--mito-cnt-axis), 180deg);
              background-color: var(--mito-cnt-mid);
            }
            100% {
              transform: rotate3d(var(--mito-cnt-axis), 360deg);
              background-color: var(--mito-cnt-env-bg, var(--mito-cnt-bg));
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .mito-cnt-badge.is-animating {
              animation: none;
            }
          }
        `,
          }}
        />

        <BadgeComp
          key={animCycle > 0 ? "mito-cnt-live" : "mito-cnt-init"}
          data-flip-cycle={animCycle}
          role={isClickable ? "button" : isTimerMode ? "timer" : "status"}
          tabIndex={isClickable ? 0 : undefined}
          aria-live="polite"
          aria-atomic="true"
          aria-disabled={disabled || undefined}
          title={computedTitle}
          className={`mito-cnt-badge mito-cnt-design-${design} mito-cnt-shape-${shape} ${
            trueGlass ? "mito-cnt-glass" : ""
          } ${isClickable ? "is-clickable" : ""} ${disabled ? "is-disabled" : ""} ${
            isAnimating ? "is-animating" : ""
          } ${className}`.trim()}
          style={style}
          onClick={(e: React.MouseEvent<HTMLElement>) => {
            triggerActivation();
            onClick?.(e);
          }}
          onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
            if (isClickable && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              triggerActivation();
            }
            onKeyDown?.(e);
          }}
          {...props}
        >
          {trueGlass && (
            <>
              <span className="mito-cnt-sheen" aria-hidden="true" />
              <span className="mito-cnt-noise" aria-hidden="true" />
            </>
          )}

          <span className="mito-cnt-value">
            {prefix !== undefined && <span className="mito-cnt-affix">{prefix}</span>}
            <span>{formattedDisplay}</span>
            {suffix !== undefined && <span className="mito-cnt-affix">{suffix}</span>}
          </span>
        </BadgeComp>

        {label !== undefined && <CounterLabel>{label}</CounterLabel>}
      </div>
    );
  }
);

CounterBase.displayName = "Counter";

/**
 * @component Counter
 * @description Enterprise-grade 3D Flipping Counter & Countdown Badge supporting click-counting,
 * autonomous countdown/stopwatch timers, controlled telemetry updates, 6 geometric shapes,
 * 4 architectural design variants, and glossy `trueGlass` optics.
 */
export const Counter = Object.assign(CounterBase, {
  Group: CounterGroup,
  Label: CounterLabel,
});

export default Counter;