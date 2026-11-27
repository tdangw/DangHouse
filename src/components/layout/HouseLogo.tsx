import React from "react";

export const HouseLogo: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Roof - Solid Blue */}
      <path 
        d="M50 15L15 45H85L50 15Z" 
        fill="#0096d6" 
      />
      
      {/* Base */}
      <rect 
        x="20" y="45" width="60" height="40" 
        rx="4" 
        fill="white" 
        stroke="#0096d6" 
        strokeWidth="4"
      />

      {/* Door - Solid Orange */}
      <rect 
        x="42" y="60" width="16" height="25" 
        rx="2" 
        fill="#f59e0b" 
      />

      {/* Windows */}
      <rect 
        x="28" y="55" width="10" height="10" 
        rx="2" 
        fill="#e2e8f0" 
      />
      <rect 
        x="62" y="55" width="10" height="10" 
        rx="2" 
        fill="#e2e8f0" 
      />
    </svg>
  );
};
