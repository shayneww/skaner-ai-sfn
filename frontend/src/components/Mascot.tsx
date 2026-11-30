// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { memo } from 'react';
import MascotFace from './MascotFace';
import guideRobot from '../assets/mascot-guide.webp';
import robot from '../assets/mascot.webp';
import waveTorso from '../assets/mascot-wave-torso.webp';
import waveHead from '../assets/mascot-wave-head.webp';
import waveUpperArm from '../assets/mascot-wave-upper-arm.webp';
import waveForearm from '../assets/mascot-wave-forearm.webp';
import waveHand from '../assets/mascot-wave-hand.webp';
import openHand from '../assets/mascot-open-hand.svg';
import armJoints from '../assets/mascot-arm-joints.svg';

export type MascotMood =
  | 'welcome'
  | 'thinking'
  | 'celebrating'
  | 'helpful'
  | 'curious'
  | 'surprised'
  | 'happy'
  | 'concerned'
  | 'proud';

// Add future outfits here; placement and animation stay independent of the artwork.
const outfits = { classic: robot } as const;

type MascotProps = {
  variant?: 'hero' | 'guide' | 'ranking';
  mood?: MascotMood;
  outfit?: keyof typeof outfits;
};

function Mascot({ variant = 'guide', mood = 'helpful', outfit = 'classic' }: MascotProps) {
  return (
    <div className={`mascot mascot--${variant} mascot--${mood}`} data-outfit={outfit} aria-hidden="true">
      <div className="mascot-orbit" />
      {variant === 'hero' && mood === 'welcome' && outfit === 'classic' ? (
        <div className="mascot-character mascot-wave">
          <img className="mascot-wave-body" src={waveTorso} alt="" width="592" height="1141" decoding="async" draggable={false} />
          <img className="mascot-wave-head" src={waveHead} alt="" width="592" height="1141" decoding="async" draggable={false} />
          <div className="mascot-wave-arm">
            <img className="mascot-wave-upper-arm" src={waveUpperArm} alt="" width="592" height="1141" decoding="async" draggable={false} />
            <img className="mascot-wave-joints" src={armJoints} alt="" width="592" height="1141" decoding="async" draggable={false} />
            <div className="mascot-wave-forearm">
              <img className="mascot-wave-forearm-art" src={waveForearm} alt="" width="592" height="1141" decoding="async" draggable={false} />
              <div className="mascot-wave-hand">
                <img className="mascot-hand-closed" src={waveHand} alt="" width="592" height="1141" decoding="async" draggable={false} />
                <img className="mascot-hand-open" src={openHand} alt="" width="592" height="1141" decoding="async" draggable={false} />
              </div>
            </div>
          </div>
        </div>
      ) : variant !== 'hero' && outfit === 'classic' ? (
        <div key={mood} className="mascot-character mascot-emotion">
          <img className="mascot-guide-art" src={guideRobot} alt="" width="592" height="1141" decoding="async" draggable={false} />
          <MascotFace mood={mood} />
          {mood === 'thinking' && <span className="mascot-emotion-symbol">···</span>}
          {mood === 'curious' && <span className="mascot-emotion-symbol">?</span>}
          {mood === 'surprised' && <span className="mascot-emotion-symbol">!</span>}
          {mood === 'celebrating' && <span className="mascot-emotion-symbol">★</span>}
          {mood === 'proud' && <span className="mascot-emotion-symbol">🏅</span>}
        </div>
      ) : (
        <img className="mascot-character" src={outfits[outfit]} alt="" width="592" height="1141" decoding="async" draggable={false} />
      )}
      <span className="mascot-spark mascot-spark--one">✦</span>
      <span className="mascot-spark mascot-spark--two">✧</span>
    </div>
  );
}

// Stage timers and camera updates must not re-render a decorative companion.
export default memo(Mascot);
