import React from "react";

export interface IconProps {
  className?: string;
  style?: React.CSSProperties;
}

export const BrandPipIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <rect x="2.5" y="2.5" width="7" height="7" rx="1.6" fill="currentColor"/>
  </svg>
);

export const ModeClassicIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d="M3 6C3 4.62 4.12 3.5 5.5 3.5H18.5C19.88 3.5 21 4.62 21 6V8.5H3V6ZM7.2 3.5L5.2 8.5H7.8L9.8 3.5H7.2ZM13.2 3.5L11.2 8.5H13.8L15.8 3.5H13.2Z" fill="currentColor"/>
    <path d="M3.8 9.2H20.2V18C20.2 19.38 19.08 20.5 17.7 20.5H6.3C4.92 20.5 3.8 19.38 3.8 18V9.2Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M9.6 12.4L14.4 17.2M14.4 12.4L9.6 17.2" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"/>
  </svg>
);

export const ModeReverseCastIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    
    <rect x="7.5" y="2.5" width="9" height="19" rx="1.8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.75"/>
    
    <rect x="2.5" y="7.5" width="19" height="9" rx="1.8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.75"/>
    
    <rect x="8.8" y="8.8" width="6.4" height="6.4" rx="1.2" fill="currentColor"/>
  </svg>
);

export const ModeCineConceptIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.85"/>
    <circle cx="12" cy="7.2" r="2.1" fill="currentColor"/>
    <circle cx="7.85" cy="14.4" r="2.1" fill="currentColor"/>
    <circle cx="16.15" cy="14.4" r="2.1" fill="currentColor"/>
    <circle cx="12" cy="12" r="1.35" fill="currentColor"/>
  </svg>
);

export const ModeDailyTicketIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <path d="M2.8 7.6C2.8 6.44 3.74 5.5 4.9 5.5H19.1C20.26 5.5 21.2 6.44 21.2 7.6V9.65C19.9 9.65 18.85 10.7 18.85 12C18.85 13.3 19.9 14.35 21.2 14.35V16.4C21.2 17.56 20.26 18.5 19.1 18.5H4.9C3.74 18.5 2.8 17.56 2.8 16.4V14.35C4.1 14.35 5.15 13.3 5.15 12C5.15 10.7 4.1 9.65 2.8 9.65V7.6Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round"/>
    <line x1="9.2" y1="6.5" x2="9.2" y2="17.5" stroke="currentColor" strokeWidth="1.75" strokeDasharray="2 2.2"/>
    <rect x="12.2" y="9.5" width="4.8" height="5" rx="1" fill="currentColor"/>
  </svg>
);

export const NavHomeActiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d="M2.5 7.4C2.5 6.07 3.57 5 4.9 5H19.1C20.43 5 21.5 6.07 21.5 7.4V9.6C20.17 9.6 19.1 10.67 19.1 12C19.1 13.33 20.17 14.4 21.5 14.4V16.6C21.5 17.93 20.43 19 19.1 19H4.9C3.57 19 2.5 17.93 2.5 16.6V14.4C3.83 14.4 4.9 13.33 4.9 12C4.9 10.67 3.83 9.6 2.5 9.6V7.4ZM8.5 7.6C8 7.6 7.6 8 7.6 8.5V9.5C7.6 10 8 10.4 8.5 10.4C9 10.4 9.4 10 9.4 9.5V8.5C9.4 8 9 7.6 8.5 7.6ZM8.5 13.6C8 13.6 7.6 14 7.6 14.5V15.5C7.6 16 8 16.4 8.5 16.4C9 16.4 9.4 16 9.4 15.5V14.5C9.4 14 9 13.6 8.5 13.6Z" fill="currentColor"/>
  </svg>
);

export const NavHomeInactiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <path d="M3 7.6C3 6.44 3.94 5.5 5.1 5.5H18.9C20.06 5.5 21 6.44 21 7.6V9.65C19.7 9.65 18.65 10.7 18.65 12C18.65 13.3 19.7 14.35 21 14.35V16.4C21 17.56 20.06 18.5 18.9 18.5H5.1C3.94 18.5 3 17.56 3 16.4V14.35C4.3 14.35 5.35 13.3 5.35 12C5.35 10.7 4.3 9.65 3 9.65V7.6Z" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round"/>
    <line x1="9" y1="6.5" x2="9" y2="17.5" stroke="currentColor" strokeWidth="1.75" strokeDasharray="2 2.2"/>
  </svg>
);

export const NavSelectActiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" fill="currentColor"/>
    <rect x="13" y="3.5" width="7.5" height="7.5" rx="2" fill="currentColor" fillOpacity="0.45"/>
    <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" fill="currentColor" fillOpacity="0.45"/>
    <rect x="13" y="13" width="7.5" height="7.5" rx="2" fill="currentColor"/>
  </svg>
);

export const NavSelectInactiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <rect x="3.8" y="3.8" width="7" height="7" rx="1.8" stroke="currentColor" strokeWidth="1.8"/>
    <rect x="13.2" y="3.8" width="7" height="7" rx="1.8" stroke="currentColor" strokeWidth="1.8"/>
    <rect x="3.8" y="13.2" width="7" height="7" rx="1.8" stroke="currentColor" strokeWidth="1.8"/>
    <rect x="13.2" y="13.2" width="7" height="7" rx="1.8" stroke="currentColor" strokeWidth="1.8"/>
  </svg>
);

export const NavRoomActiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <rect x="3" y="5" width="11.5" height="11.5" rx="2.4" fill="currentColor" fillOpacity="0.4"/>
    <rect x="9.5" y="7.5" width="11.5" height="11.5" rx="2.4" fill="currentColor"/>
  </svg>
);

export const NavRoomInactiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <rect x="3.5" y="5" width="11" height="11" rx="2.2" stroke="currentColor" strokeWidth="1.8"/>
    <rect x="9.5" y="8" width="11" height="11" rx="2.2" fill="#0B0D12" stroke="currentColor" strokeWidth="1.8"/>
  </svg>
);

export const NavProfileActiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d="M4 5.6C4 4.44 4.94 3.5 6.1 3.5H17.9C19.06 3.5 20 4.44 20 5.6V18.4C20 19.56 19.06 20.5 17.9 20.5H6.1C4.94 20.5 4 19.56 4 18.4V5.6ZM12 7.3C10.56 7.3 9.4 8.46 9.4 9.9C9.4 11.34 10.56 12.5 12 12.5C13.44 12.5 14.6 11.34 14.6 9.9C14.6 8.46 13.44 7.3 12 7.3ZM7.5 17.1C7.5 15.15 9.5 13.8 12 13.8C14.5 13.8 16.5 15.15 16.5 17.1V17.5H7.5V17.1Z" fill="currentColor"/>
  </svg>
);

export const NavProfileInactiveIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <rect x="4.2" y="3.8" width="15.6" height="16.4" rx="2.4" stroke="currentColor" strokeWidth="1.8"/>
    <circle cx="12" cy="9.8" r="2.4" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M7.9 17.2C8.4 15.25 10 14.2 12 14.2C14 14.2 15.6 15.25 16.1 17.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

export const StreakFlameIcon: React.FC<IconProps> = ({ className = "w-4 h-4", style }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={style} aria-hidden="true">
    <path d="M12.5 2.4C13.8 5.6 18 8.8 18 14C18 18.1 15.3 21.4 12 21.4C8.7 21.4 6 18.1 6 14C6 10.9 7.8 8.3 9.4 6.6C9.3 8.3 10.2 9.4 11.2 9.7C10.8 7.2 11.3 4.5 12.5 2.4Z" fill="currentColor"/>
    <path d="M12 13.2C13 14.6 14.3 15.8 14.3 17.4C14.3 18.8 13.3 19.8 12 19.8C10.7 19.8 9.7 18.8 9.7 17.4C9.7 15.8 11 14.6 12 13.2Z" fill="#0B0D12"/>
  </svg>
);

