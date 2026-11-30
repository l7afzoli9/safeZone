import React from 'react';

interface TheftIconProps extends React.SVGProps<SVGSVGElement> {
  strokeWidth?: number | string;
}

/**
 * Custom line-art icon for "Vol ou tentative de vol" (handbag + grabbing hand),
 * matching Lucide icon sizing and currentColor stroke conventions.
 */
export const TheftIcon: React.FC<TheftIconProps> = ({
  className = 'h-4 w-4',
  strokeWidth = 1.75,
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    {/* Handbag handle */}
    <path d="M9 9V7a3 3 0 0 1 6 0v2" />
    {/* Handbag body */}
    <path d="M5.5 9h11a2 2 0 0 1 2 2v5a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 16v-5a2 2 0 0 1 2-2Z" />
    {/* Handbag flap */}
    <path d="M3.5 11.5c2 1.8 4.8 2.2 7.5 2.2s5.5-.4 7.5-2.2" />
    {/* Clasps */}
    <path d="M8 13v1.2" />
    <path d="M14 13v1.2" />
    {/* Grabbing hand */}
    <path d="M18.5 11.5c1.6.9 2.8 2.4 2.8 4.2v2.3" />
    <path d="M14.5 15.8c.8-.8 1.9-.6 2.6.2l1.2 1.2" />
    <path d="M14.5 18.5c1.1 1.4 2.4 2.2 4 2.5l.8 1" />
  </svg>
);
