import { useState } from 'react';

export function AthleteAvatar({
  src,
  name = 'Athlete',
  className = 'w-14 h-14',
  fallbackClassName = 'bg-[#FC4C02] text-white text-xl',
}) {
  const [failed, setFailed] = useState(false);

  const hasRemoteUrl = typeof src === 'string' && /^https?:\/\//i.test(src);
  const imageSrc = hasRemoteUrl ? '/api/auth/avatar' : null;

  if (!imageSrc || failed) {
    return (
      <div
        className={`${className} rounded-full flex items-center justify-center font-display font-bold shrink-0 ${fallbackClassName}`}
      >
        {(name?.[0] || 'A').toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={name}
      onError={() => setFailed(true)}
      className={`${className} rounded-full object-cover shrink-0`}
    />
  );
}
