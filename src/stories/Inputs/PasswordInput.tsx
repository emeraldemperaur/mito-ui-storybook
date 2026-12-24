"use client";

import React, { useRef, useState, useEffect, type JSX, useId, useContext } from "react";
import { getIn, type FormikContextType, FormikContext } from "formik";
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { EyeOpenIcon, EyeNoneIcon, LockClosedIcon } from '@radix-ui/react-icons';
import { Icon } from "../../components/icons/Icons";
import { Column } from "../Layout/Column"; 
import { adjustColor, getNearestParentBackground } from "../../utils/Vinci";
import { type InputDesign } from "./Input";

/**
- @interface PasswordInputProps
- @description Strongly-typed attributes extending native HTML input behaviors with secure credential features.
- Optimized for MCP context-injection to ensure flawless form pipeline integration.
 */
export interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'type'> {
  /** 
- @description Unique identifier mapping the input to its Formik state and DOM label. 
- @required
   */
  alias: string;
  /** 
- @description Text rendered above the input or floating over the border.
   */
  inputLabel?: string;
  /** 
- @description Toggles the interactive floating label animation.
- @default false
   */
  floatingLabel?: boolean;
  /**
- @description The core architectural design variant of the input field.
- @default 'outline'
   */
  design?: InputDesign;
  /** 
- @description Forces the component into dark mode, overriding system or parent theme contexts. 
   */
  darkMode?: boolean;
  /** 
- @description Dynamic base background color for light mode. Injected as `--mito-input-bg`.
   */
  backgroundColor?: string;
  /** 
- @description Dynamic base background color specifically for dark mode contexts.
   */
  darkBackgroundColor?: string;
  /** 
- @description Standard text and icon color for light mode. Injected as `--mito-input-text`.
   */
  textColor?: string;
  /** 
- @description Standard text and icon color specifically for dark mode contexts.
   */
  darkTextColor?: string;
  /** 
- @description Validation failure text color for light mode. Injected as `--mito-input-error`.
   */
  errorTextColor?: string;
  /** 
- @description Validation failure text color for dark mode. Injected as `--mito-input-error-dark`.
   */
  darkErrorTextColor?: string;
  /** 
- @description Highlight color applied to the active/focused border and icons. 
   */
  activeColor?: string;
  /** 
- @description Font family override to match specific UI brand primitives. 
   */
  fontFamily?: string;
  /** 
- @description Toggles an active hint tooltip next to the label. 
   */
  isHinted?: boolean;
  /** 
- @description The informational text displayed inside the hint tooltip. 
   */
  hintText?: string;
  /** 
- @description Optional URL to open when the hint tooltip icon is clicked. 
   */
  hintUrl?: string;
  /** 
- @description Explicit error message string. Overrides Formik validation errors if provided. 
   */
  errorText?: string;
  /** 
- @description Viewport column width configuration value (1 to 12). 
- @default 12 
   */
  width?: number;
  /** 
- @description Forces container layouts to break downward onto a fresh structural row line. 
   */
  newRow?: boolean;
  /** 
- @description Specific custom style class selector appended to the root container. 
   */
  className?: string;
  /** 
- @description Inline modification style rules object. 
   */
  style?: React.CSSProperties;
  /** 
- @description Explicit Formik context object injected for nested step fields. 
   */
  formikContext?: FormikContextType<any>;
}

/**
- @component PasswordInput
- @description Secure credential field. Includes a native semantic visibility toggle button mapped securely to accessibility trees,
- maintaining absolute visual parity with standard `Input` variants (Neumorphic, Skeuomorphic, Outline, Material) without external theme provider dependencies.
 */
export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(({
  alias,
  inputLabel,
  floatingLabel = false,
  design = 'outline',
  darkMode = false,
  backgroundColor,
  darkBackgroundColor,
  textColor,
  darkTextColor,
  errorTextColor,
  darkErrorTextColor,
  activeColor,
  fontFamily,
  width = 12,
  newRow,
  placeholder = "••••••••",
  readOnly,
  isHinted,
  hintText,
  hintUrl,
  errorText,
  className = "",
  style,
  formikContext,
  value,
  onChange,
  onFocus,
  onBlur,
  ...props
}, ref): JSX.Element => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [neuVars, setNeuVars] = useState<React.CSSProperties>({});
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const internalId = useId();
  const inputId = `${alias}-input-${internalId}`;

  const fallbackContext = useContext(FormikContext) as FormikContextType<any> | undefined;
  const activeContext = formikContext || fallbackContext;
    
  // Hybrid State Engine: Use Formik if available, else fallback to standard controlled props
  const isFormik = activeContext !== undefined && typeof activeContext.setFieldValue === 'function';
  const fieldValue = isFormik ? getIn(activeContext!.values, alias) : value;
  const fieldError = isFormik ? getIn(activeContext!.errors, alias) : null;
  const fieldTouched = isFormik ? getIn(activeContext!.touched, alias) : null;
  
  const hasError = Boolean((fieldTouched && fieldError) || errorText);
  const displayError = errorText || fieldError;
  const hasValue = fieldValue !== undefined && fieldValue !== null && String(fieldValue).length > 0;
  const isFloating = floatingLabel && (isFocused || hasValue);

  const themeClass = darkMode ? 'mito-input-dark' : '';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isFormik) activeContext.handleChange(e);
    if (onChange) onChange(e);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (isFormik) activeContext.handleBlur(e);
    if (onBlur) onBlur(e);
  };

  useEffect(() => {
    if ((design === 'neumorphic' || design === 'skeuomorphic') && containerRef.current) {
      const explicitBg = darkMode ? (darkBackgroundColor || backgroundColor) : backgroundColor;
      const parentBg =
        explicitBg ||
        getNearestParentBackground(containerRef.current.parentElement) ||
        (darkMode ? '#1f2937' : '#e0e5ec');
      setNeuVars({
        '--mito-input-bg-env': parentBg,
        '--mito-input-shadow-dark': adjustColor(parentBg, -15), 
        '--mito-input-shadow-light': adjustColor(parentBg, 15),
      } as React.CSSProperties);
    }
  }, [design, darkMode, backgroundColor, darkBackgroundColor]);

  const customStyles = {
    ...style,
    ...neuVars,
    '--mito-input-bg': backgroundColor,
    '--mito-input-bg-dark': darkBackgroundColor || backgroundColor,
    '--mito-input-text': textColor,
    '--mito-input-text-dark': darkTextColor || textColor,
    '--mito-input-error': errorTextColor || '#ef4444',
    '--mito-input-error-dark': darkErrorTextColor || errorTextColor || '#f87171',
    '--mito-input-active': activeColor || '#2563eb',
    '--mito-input-font': fontFamily,
  } as React.CSSProperties & Record<string, any>;

  Object.keys(customStyles).forEach(key => customStyles[key] === undefined && delete customStyles[key]);

  return (
    <Column span={width} newLine={newRow}>
      <div 
        ref={containerRef}
        className={`mito-input-wrapper mito-password-wrapper ${themeClass} ${className}`}
        style={customStyles}
      >
        <style dangerouslySetInnerHTML={{ __html: `
          .mito-password-wrapper {
            --scoped-bg: var(--mito-input-bg, #ffffff);
            --scoped-text: var(--mito-input-text, #111827);
            --scoped-placeholder: #9ca3af;
            --scoped-border: #d1d5db;
            --scoped-active: var(--mito-input-active, #2563eb);
            --scoped-error: var(--mito-input-error, #ef4444);
            --scoped-font: var(--mito-input-font, system-ui, -apple-system, sans-serif);
            
            display: flex;
            flex-direction: column;
            width: 100%;
            font-family: var(--scoped-font);
            position: relative;
          }
          
          .mito-password-wrapper.mito-input-dark {
            --scoped-bg: var(--mito-input-bg-dark, #1f2937);
            --scoped-text: var(--mito-input-text-dark, #f9fafb);
            --scoped-placeholder: #6b7280;
            --scoped-border: #4b5563;
            --scoped-error: var(--mito-input-error-dark, #f87171);
          }

          .mito-password-wrapper .mito-input-label-static {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--scoped-text);
            margin-bottom: 0.5rem;
            display: flex;
            align-items: center;
            gap: 0.35rem;
          }

          .mito-password-wrapper .mito-input-base {
            position: relative;
            display: flex;
            align-items: center;
            width: 100%;
            box-sizing: border-box;
            transition: all 0.3s ease;
          }

          .mito-password-wrapper .mito-input-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--scoped-placeholder);
            position: absolute;
            width: auto;
            height: auto;
            z-index: 2;
            transition: color 0.3s ease;
          }
          .mito-password-wrapper .mito-input-icon.left { left: 12px; right: auto; pointer-events: none; }
          .mito-password-wrapper .mito-input-icon.right { right: 8px; left: auto; pointer-events: auto; }
          .mito-password-wrapper .mito-input-base:focus-within .mito-input-icon { color: var(--scoped-active); }
          .mito-password-wrapper .mito-input-base[data-error="true"] .mito-input-icon { color: var(--scoped-error); }

          /* Native Self-Contained Visibility Toggle Button */
          .mito-password-wrapper .mito-password-toggle-btn {
            appearance: none;
            background: transparent;
            border: none;
            margin: 0;
            padding: 4px;
            width: 28px;
            min-width: 28px;
            max-width: 28px;
            height: 28px;
            flex: 0 0 28px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: inherit;
            cursor: pointer;
            transition: background-color 0.2s ease, color 0.2s ease, transform 0.1s ease;
          }
          .mito-password-wrapper .mito-password-toggle-btn:hover:not(:disabled) {
            background-color: rgba(156, 163, 175, 0.16);
          }
          .mito-password-wrapper .mito-password-toggle-btn:active:not(:disabled) {
            transform: scale(0.94);
          }
          .mito-password-wrapper .mito-password-toggle-btn:focus-visible {
            outline: 2px solid var(--scoped-active);
            outline-offset: 1px;
          }
          .mito-password-wrapper .mito-password-toggle-btn:disabled {
            cursor: default;
            opacity: 0.5;
          }

          .mito-password-wrapper .mito-input-field {
            width: 100%;
            min-height: 0;
            height: auto;
            margin: 0;
            line-height: 1.4;
            resize: none;
            font-family: inherit;
            font-size: 0.95rem;
            color: var(--scoped-text);
            background: transparent;
            border: none;
            outline: none;
            box-sizing: border-box;
            transition: all 0.3s ease;
            letter-spacing: normal;
          }
          .mito-password-wrapper .mito-input-field[type="password"] { letter-spacing: 0.2em; }
          .mito-password-wrapper .mito-input-field::placeholder { color: var(--scoped-placeholder); opacity: 1; transition: opacity 0.2s ease; letter-spacing: normal; }
          .mito-password-wrapper .mito-input-field:focus::placeholder { opacity: 0.5; }

          /* --- Padding Adjustments for Icons --- */
          .mito-password-wrapper .mito-input-field.has-icon-left { padding-left: 38px !important; }
          .mito-password-wrapper .mito-input-field.has-icon-right { padding-right: 44px !important; }

          /* --- Outline Variant --- */
          .mito-password-wrapper .mito-input-outline {
            background-color: var(--scoped-bg);
            border: 1px solid var(--scoped-border);
            border-radius: 6px;
          }
          .mito-password-wrapper .mito-input-outline .mito-input-field { padding: 12px 14px; }
          .mito-password-wrapper .mito-input-outline:focus-within { border-color: var(--scoped-active); box-shadow: 0 0 0 1px var(--scoped-active); }
          .mito-password-wrapper .mito-input-outline[data-error="true"] { border-color: var(--scoped-error); box-shadow: 0 0 0 1px var(--scoped-error); }
          
          /* Floating Label Logic (Outline only) */
          .mito-password-wrapper .mito-input-floating-label {
            position: absolute;
            left: 14px;
            top: 50%;
            transform: translateY(-50%);
            font-size: 0.95rem;
            color: var(--scoped-placeholder);
            pointer-events: none;
            background-color: var(--scoped-bg);
            padding: 0 4px;
            transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
            z-index: 1;
            margin-left: -4px;
          }
          .mito-password-wrapper .mito-input-floating-label.has-icon { left: 38px; }
          .mito-password-wrapper .mito-input-floating-label.floating {
            top: 0;
            left: 10px;
            font-size: 0.75rem;
            color: var(--scoped-active);
            font-weight: 500;
          }
          .mito-password-wrapper .mito-input-floating-label.floating.has-icon { left: 10px; }
          .mito-password-wrapper .mito-input-outline[data-error="true"] .mito-input-floating-label.floating { color: var(--scoped-error); }

          /* --- Material Variant --- */
          .mito-password-wrapper .mito-input-material {
            background-color: transparent;
            border-bottom: 2px solid var(--scoped-border);
            border-radius: 4px 4px 0 0;
          }
          .mito-password-wrapper .mito-input-material .mito-input-field { padding: 8px 0; }
          .mito-password-wrapper .mito-input-material.has-icon-left .mito-input-field { padding-left: 32px !important; }
          .mito-password-wrapper .mito-input-material:focus-within {
            border-image: linear-gradient(to right, var(--scoped-active), #0202020a);
            border-image-slice: 1;
            border-bottom-width: 2px;
            background-color: rgba(156, 163, 175, 0.05);
          }
          .mito-password-wrapper .mito-input-material[data-error="true"] { border-bottom-color: var(--scoped-error); border-image: none; }
          .mito-password-wrapper .mito-input-material .mito-input-icon.left { left: 4px; right: auto; }
          .mito-password-wrapper .mito-input-material .mito-input-icon.right { right: 2px; left: auto; }
          
          /* Material Floating Label */
          .mito-password-wrapper .mito-input-material .mito-input-floating-label {
            left: 0;
            background: transparent;
            margin-left: 0;
          }
          .mito-password-wrapper .mito-input-material .mito-input-floating-label.has-icon { left: 32px; }
          .mito-password-wrapper .mito-input-material .mito-input-floating-label.floating {
            top: -8px;
            left: 0;
          }

          /* --- Neumorphic Variant --- */
          .mito-password-wrapper .mito-input-neumorphic {
            background-color: var(--mito-input-bg-env);
            border-radius: 8px;
            box-shadow: inset 3px 3px 6px var(--mito-input-shadow-dark), inset -3px -3px 6px var(--mito-input-shadow-light);
            border: 1px solid transparent;
          }
          .mito-password-wrapper .mito-input-neumorphic .mito-input-field { padding: 14px 16px; }
          .mito-password-wrapper .mito-input-neumorphic:focus-within { box-shadow: inset 4px 4px 8px var(--mito-input-shadow-dark), inset -4px -4px 8px var(--mito-input-shadow-light); }
          .mito-password-wrapper .mito-input-neumorphic[data-error="true"] { border-color: var(--scoped-error); }
          .mito-password-wrapper .mito-input-neumorphic .mito-input-floating-label { background: transparent; }

          /* --- Skeuomorphic Variant --- */
          .mito-password-wrapper .mito-input-skeuomorphic {
            background-color: var(--mito-input-bg-env);
            background-image: linear-gradient(to bottom, rgba(0,0,0,0.06) 0%, rgba(255,255,255,0) 100%);
            border-radius: 6px;
            box-shadow: inset 0 2px 4px rgba(0,0,0,0.15), 0 1px 0 rgba(255,255,255,0.8);
            border: 1px solid rgba(0,0,0,0.2);
          }
          .mito-password-wrapper.mito-input-dark .mito-input-skeuomorphic {
            background-image: linear-gradient(to bottom, rgba(0,0,0,0.4) 0%, rgba(255,255,255,0) 100%);
            box-shadow: inset 0 2px 6px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.1);
            border-color: rgba(255,255,255,0.1);
          }
          .mito-password-wrapper .mito-input-skeuomorphic .mito-input-field { padding: 12px 14px; }
          .mito-password-wrapper .mito-input-skeuomorphic:focus-within { box-shadow: inset 0 2px 6px rgba(0,0,0,0.2), 0 0 0 2px rgba(37, 99, 235, 0.4); }
          .mito-password-wrapper .mito-input-skeuomorphic[data-error="true"] { border-color: var(--scoped-error); box-shadow: inset 0 2px 6px rgba(0,0,0,0.2), 0 0 0 1px var(--scoped-error); }
          
          /* Validation Text */
          .mito-password-wrapper .mito-input-error-text {
            font-size: 0.75rem;
            color: var(--scoped-error);
            margin-top: 6px;
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 4px;
            animation: mito-fade-in 0.3s ease;
          }
          @keyframes mito-fade-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        `}} />
        
        {inputLabel && !floatingLabel && (
          <label className="mito-input-label-static" htmlFor={inputId}>
            {inputLabel}
            {isHinted && (
              <TooltipPrimitive.Provider delayDuration={300}>
                <TooltipPrimitive.Root>
                  <TooltipPrimitive.Trigger asChild>
                    <a href={hintUrl || "#"} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', pointerEvents: 'auto' }}>
                      <Icon name="questionmarkcircled" height="14" width="14" style={{ color: 'var(--scoped-placeholder)', marginLeft: '4px' }} />
                    </a>
                  </TooltipPrimitive.Trigger>
                  <TooltipPrimitive.Portal>
                    <TooltipPrimitive.Content 
                      sideOffset={5} 
                      style={{ 
                        backgroundColor: darkMode ? '#374151' : '#111827', 
                        color: '#f9fafb', 
                        padding: '6px 10px', 
                        borderRadius: '4px', 
                        fontSize: '0.75rem',
                        fontFamily: 'inherit',
                        zIndex: 50
                      }}
                    >
                      {hintText || "Information"}
                      <TooltipPrimitive.Arrow style={{ fill: darkMode ? '#374151' : '#111827' }} />
                    </TooltipPrimitive.Content>
                  </TooltipPrimitive.Portal>
                </TooltipPrimitive.Root>
              </TooltipPrimitive.Provider>
            )}
          </label>
        )}

        <div className={`mito-input-base mito-input-${design} has-icon-left has-icon-right`} data-error={hasError}>
          
          <div className="mito-input-icon left">
            <LockClosedIcon width="16" height="16" />
          </div>
          
          {inputLabel && floatingLabel && (
            <label 
              className={`mito-input-floating-label ${isFloating ? 'floating' : ''} has-icon`} 
              htmlFor={inputId}
            >
              {inputLabel}
            </label>
          )}

          <input
            ref={ref}
            id={inputId}
            name={alias}
            type={showPassword ? "text" : "password"}
            value={fieldValue !== undefined ? fieldValue : ''}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            readOnly={readOnly}
            placeholder={floatingLabel && !isFocused ? '' : placeholder}
            aria-invalid={hasError}
            aria-describedby={hasError ? `${alias}-error` : undefined}
            autoComplete="current-password"
            className="mito-input-field has-icon-left has-icon-right"
            {...props}
          />

          <div className="mito-input-icon right">
            <TooltipPrimitive.Provider delayDuration={300}>
              <TooltipPrimitive.Root>
                <TooltipPrimitive.Trigger asChild>
                  <button
                    type="button"
                    className="mito-password-toggle-btn"
                    disabled={props.disabled}
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOpenIcon width="18" height="18" /> : <EyeNoneIcon width="18" height="18" />}
                  </button>
                </TooltipPrimitive.Trigger>
                <TooltipPrimitive.Portal>
                  <TooltipPrimitive.Content 
                    sideOffset={5} 
                    style={{ 
                      backgroundColor: darkMode ? '#374151' : '#111827', 
                      color: '#f9fafb', 
                      padding: '6px 10px', 
                      borderRadius: '4px', 
                      fontSize: '0.75rem',
                      fontFamily: 'inherit',
                      zIndex: 50
                    }}
                  >
                    {showPassword ? "Hide password" : "Show password"}
                    <TooltipPrimitive.Arrow style={{ fill: darkMode ? '#374151' : '#111827' }} />
                  </TooltipPrimitive.Content>
                </TooltipPrimitive.Portal>
              </TooltipPrimitive.Root>
            </TooltipPrimitive.Provider>
          </div>
        </div>

        {hasError && displayError && (
          <span id={`${alias}-error`} className="mito-input-error-text" role="alert">
            <Icon name="error" width="12" height="12" aria-hidden="true" />
            {typeof displayError === 'string' ? displayError : "Invalid password"}
          </span>
        )}
      </div>
    </Column>
  );
});

PasswordInput.displayName = 'PasswordInput';