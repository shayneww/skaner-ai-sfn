// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import type { MascotMood } from './Mascot';

/** Static vector expressions: no timers, canvas redraws, filters or SVG morphing. */
export default function MascotFace({ mood }: { mood: MascotMood }) {
  let eyes;
  switch (mood) {
    case 'curious':
      eyes = <><circle cx="200" cy="360" r="24" /><circle cx="380" cy="357" r="31" /><path d="M169 310 Q198 294 226 309 M350 304 L407 298" strokeWidth="7" /></>;
      break;
    case 'thinking':
      eyes = <><path d="M165 365 L235 365 M345 365 Q380 340 415 365" /><path d="M167 325 L230 334 M351 326 L413 316" strokeWidth="7" /></>;
      break;
    case 'surprised':
      eyes = <><ellipse cx="200" cy="357" rx="27" ry="36" /><ellipse cx="380" cy="357" rx="27" ry="36" /><ellipse cx="290" cy="427" rx="12" ry="17" strokeWidth="8" /></>;
      break;
    case 'concerned':
      eyes = <><path d="M166 367 Q200 345 234 367 M346 367 Q380 345 414 367" /><path d="M171 319 L228 335 M352 335 L409 319 M270 433 Q290 417 310 433" strokeWidth="7" /></>;
      break;
    case 'celebrating':
      eyes = <><path d="M165 371 Q200 321 235 371 M345 371 Q380 321 415 371" /><path d="M263 410 Q290 445 317 410" strokeWidth="10" /><path d="M138 397 L154 403 M426 403 L442 397" strokeWidth="8" /></>;
      break;
    case 'happy':
      eyes = <><path d="M165 369 Q200 329 235 369 M345 369 Q380 329 415 369" /><path d="M270 416 Q290 433 310 416" strokeWidth="8" /></>;
      break;
    case 'proud':
      // Wink + one raised brow + a wide, sure smile: "I know you did it!".
      eyes = <>
        <path d="M166 364 Q200 334 234 364" />
        <circle cx="381" cy="356" r="26" />
        <path d="M168 316 L228 326 M352 314 L412 302" strokeWidth="7" />
        <path d="M256 412 Q292 452 328 408" strokeWidth="10" />
      </>;
      break;
    default:
      eyes = <><path d="M165 370 Q200 328 235 370 M345 370 Q380 328 415 370" /></>;
  }

  return (
    <svg className="mascot-face" viewBox="0 0 592 1141" aria-hidden="true" focusable="false">
      <g fill="none" stroke={mood === 'concerned' ? '#ffe08a' : '#3edcf6'} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round">
        {eyes}
      </g>
    </svg>
  );
}
