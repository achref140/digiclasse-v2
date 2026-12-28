/** Décor de la page de connexion : gribouillis de cahier (étoile, crayon, règle, bulles). */
export function AuthArt() {
  return (
    <svg className="doodles" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="520" cy="90" r="70" fill="#3a5bf0" />
      <circle cx="60" cy="640" r="110" fill="#1f3cc4" />
      <path d="M40 300c40-40 80 40 120 0s80 40 120 0 80 40 120 0" fill="none" stroke="#ffc21a" strokeWidth="8" strokeLinecap="round" />
      <path d="M400 560l38-78 86 12-62 60 14 86-76-42-76 42 14-86-62-60 86-12z" transform="translate(-300 -150) scale(.8)" fill="#ffc21a" stroke="#14213d" strokeWidth="5" strokeLinejoin="round" />
      <g transform="translate(380 190) rotate(28)">
        <rect width="230" height="40" rx="8" fill="#ff5a5f" stroke="#14213d" strokeWidth="5" />
        <path d="M230 0l44 20-44 20z" fill="#ffe0b8" stroke="#14213d" strokeWidth="5" strokeLinejoin="round" />
        <path d="M262 14l12 6-12 6z" fill="#14213d" />
        <rect x="0" width="36" height="40" fill="#c9c9d6" stroke="#14213d" strokeWidth="5" />
      </g>
      <g transform="translate(70 130) rotate(-14)">
        <rect width="210" height="46" rx="8" fill="#12a98a" stroke="#14213d" strokeWidth="5" />
        <path d="M30 0v18M60 0v12M90 0v18M120 0v12M150 0v18M180 0v12" stroke="#14213d" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="500" cy="410" r="26" fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="4 14" strokeLinecap="round" />
      <circle cx="330" cy="430" r="16" fill="#ff6fb1" stroke="#14213d" strokeWidth="4" />
      <circle cx="540" cy="620" r="12" fill="#7a4dff" stroke="#14213d" strokeWidth="4" />
    </svg>
  );
}
