import React, { useState } from 'react';
import { PROFILE_AVATAR_URL } from '../types';

interface UserAvatarProps {
  src?: string | null;
  alt?: string;
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  alt = 'الصورة الشخصية',
  className = 'w-10 h-10 rounded-full object-cover shrink-0',
}) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = !failed && src ? src : !failed ? PROFILE_AVATAR_URL : '';

  if (!resolvedSrc) {
    return (
      <span
        className={`${className} bg-gradient-to-br from-pastel-pink to-dusty-rose text-on-primary-container inline-flex items-center justify-center`}
        aria-label={alt}
      >
        <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
          person
        </span>
      </span>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
