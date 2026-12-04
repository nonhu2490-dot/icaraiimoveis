import React from 'react';

export function WhatsAppOfficialIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.625.76 5.07 2.072 7.131L2.667 29.333l6.41-2.012A13.26 13.26 0 0 0 16 29.333c7.36 0 13.333-5.973 13.333-13.333S23.36 2.667 16 2.667Zm7.743 18.814c-.325.915-1.91 1.751-2.64 1.855-.685.098-1.552.14-2.504-.163-.577-.183-1.318-.428-2.266-.837-3.988-1.721-6.592-5.736-6.791-6.001-.198-.265-1.622-2.157-1.622-4.115s1.026-2.921 1.39-3.32c.364-.398.795-.497 1.06-.497.265 0 .53.002.762.014.245.012.573-.093.896.683.325.781 1.106 2.697 1.205 2.896.099.199.166.431.033.696-.132.265-.199.431-.397.663-.199.232-.418.518-.596.696-.199.198-.406.413-.175.811.232.397 1.03 1.699 2.212 2.752 1.52 1.355 2.801 1.775 3.199 1.974.397.199.629.166.861-.099.232-.265.994-1.159 1.259-1.557.265-.397.53-.331.894-.199.364.132 2.318 1.093 2.716 1.292.397.199.662.298.761.464.099.166.099.961-.226 1.876Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function InstagramOfficialIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="5.5"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" r="4.25" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1.25" fill="currentColor" />
    </svg>
  );
}
