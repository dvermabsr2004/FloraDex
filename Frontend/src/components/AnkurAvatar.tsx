import { useState } from 'react';

const ANKUR_MASCOT_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDGQQc7IS5YXBFVFBo1aIbmMJnVtYYs5i1Ro0lw0RKi-FwQxT2JMZIK7cHDaB0OqT9C4rgHzDDnQmNIsTmWWKPK-J5BmkDVnrG-GK6aljxCeAjXSEeHRWpHV2vDt3l_ZJAXDHg0qiP5-8_xxnYG9H4nCRQoKTyqrUclLYluR7uqoQ4jlPl1BnXIKA4hGJpQ68ZCIs94UPDYc-BkGsCRoQ2WO7pwLbbyNfAq_Y82NWmpSTnd-Fk';

interface AnkurAvatarProps {
  className?: string;
}

export function AnkurAvatar({ className = 'w-24 h-24 rounded-md' }: AnkurAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`${className} shrink-0 bg-leaf-green-soft flex items-center justify-center overflow-hidden`}
        role="img"
        aria-label="Ankur the friendly sprouting seed mascot"
      >
        <svg viewBox="0 0 96 96" className="w-20 h-20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M48 32C48 20 38 14 29 18C32 28 40 34 48 32Z" fill="#2E9E5B" />
          <path d="M48 32C48 18 59 12 69 17C65 28 57 34 48 32Z" fill="#006D38" />
          <path
            d="M48 31C33 31 24 46 24 61C24 75 34.5 84 48 84C61.5 84 72 75 72 61C72 46 63 31 48 31Z"
            fill="#FFC94A"
            stroke="#795900"
            strokeWidth="2.5"
          />
          <circle cx="39" cy="57" r="3.5" fill="#1F2D25" />
          <circle cx="57" cy="57" r="3.5" fill="#1F2D25" />
          <circle cx="33" cy="63" r="4" fill="#FF7A6B" fillOpacity="0.55" />
          <circle cx="63" cy="63" r="4" fill="#FF7A6B" fillOpacity="0.55" />
          <path d="M42 65C44.5 68.5 51.5 68.5 54 65" stroke="#1F2D25" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={ANKUR_MASCOT_URL}
      alt="Ankur the friendly sprouting seed mascot"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${className} object-cover shrink-0 bg-light-surface`}
    />
  );
}
