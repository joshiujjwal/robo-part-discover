import { useId } from 'react';
import type { ArchitectureId } from '@robo-part-discover/api/types';
import { t } from '../lib/i18n';

const NAMES = {
  wheeled: 'Wheeled robot',
  torso: 'Tabletop torso',
  'wheeled-humanoid': 'Wheeled humanoid',
  biped: 'Walking humanoid',
  arm: 'Robot arm',
  drone: 'Flying robot',
} satisfies Record<ArchitectureId, string>;

/** A conceptual robot silhouette, never an engineering or wiring diagram. */
export interface RobotFigureProps {
  architecture: ArchitectureId;
}

/** Make physical architecture differences legible without implying reviewed hardware. */
export function RobotFigure({ architecture }: RobotFigureProps) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 180 156"
      fill="none"
      role="img"
      aria-labelledby={`${id}-title ${id}-description`}
      className="h-full w-full text-slate-600"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <title id={`${id}-title`}>{t(NAMES[architecture])}</title>
      <desc id={`${id}-description`}>
        {t('Concept silhouette only. Not a wiring diagram or validated build.')}
      </desc>
      <path d="M15 143H165" className="text-slate-300" />
      {architecture === 'wheeled' ? (
        <>
          <rect
            x="44"
            y="97"
            width="92"
            height="29"
            rx="8"
            className="fill-white"
          />
          <path d="M90 97V72" />
          <rect
            x="70"
            y="52"
            width="40"
            height="23"
            rx="7"
            className="fill-teal-50"
          />
          <circle
            cx="82"
            cy="63"
            r="3"
            className="fill-teal-700 text-teal-700"
          />
          <circle
            cx="98"
            cy="63"
            r="3"
            className="fill-teal-700 text-teal-700"
          />
          <path d="M64 109H80M91 109H113" className="text-slate-300" />
        </>
      ) : architecture === 'arm' ? (
        <>
          <rect
            x="60"
            y="132"
            width="61"
            height="10"
            rx="3"
            className="fill-white"
          />
          <path
            d="M90 132V101L52 67L108 38L134 64"
            strokeWidth="8"
            className="text-slate-300"
          />
          <path d="M90 132V101L52 67L108 38L134 64" />
          <circle cx="90" cy="101" r="7" className="fill-teal-50" />
          <circle cx="52" cy="67" r="7" className="fill-teal-50" />
          <circle cx="108" cy="38" r="7" className="fill-teal-50" />
          <path d="M130 60L144 59L152 71M136 67L134 80L145 85" />
        </>
      ) : architecture === 'drone' ? (
        <>
          <path
            d="M47 45L133 112M133 45L47 112"
            strokeWidth="6"
            className="text-slate-300"
          />
          <rect
            x="72"
            y="65"
            width="36"
            height="28"
            rx="9"
            className="fill-teal-50"
          />
          <ellipse cx="42" cy="42" rx="25" ry="9" className="fill-white" />
          <ellipse cx="138" cy="42" rx="25" ry="9" className="fill-white" />
          <ellipse cx="42" cy="115" rx="25" ry="9" className="fill-white" />
          <ellipse cx="138" cy="115" rx="25" ry="9" className="fill-white" />
          <path
            d="M34 42H50M130 42H146M34 115H50M130 115H146"
            className="text-teal-700"
          />
        </>
      ) : (
        <>
          <rect
            x="73"
            y="19"
            width="34"
            height="25"
            rx="8"
            className="fill-white"
          />
          <path d="M90 44V53" />
          <circle
            cx="82"
            cy="30"
            r="2"
            className="fill-teal-700 text-teal-700"
          />
          <circle
            cx="98"
            cy="30"
            r="2"
            className="fill-teal-700 text-teal-700"
          />
          <rect
            x="68"
            y="53"
            width="44"
            height="42"
            rx="9"
            className="fill-teal-50"
          />
          <path d="M68 61L49 77L40 96M112 61L132 46L140 24" />
          <circle cx="49" cy="77" r="4" className="fill-white" />
          <circle cx="132" cy="46" r="4" className="fill-white" />
          <path d="M81 69H99M81 78H93" className="text-teal-700" />
          {architecture === 'torso' && (
            <>
              <path d="M90 95V132" />
              <rect
                x="61"
                y="132"
                width="58"
                height="10"
                rx="3"
                className="fill-white"
              />
            </>
          )}
          {architecture === 'biped' && (
            <>
              <path d="M79 95L69 115L66 138H52M101 95L112 115L119 138H132" />
              <circle cx="69" cy="115" r="4" className="fill-white" />
              <circle cx="112" cy="115" r="4" className="fill-white" />
            </>
          )}
          {architecture === 'wheeled-humanoid' && (
            <>
              <path d="M90 95V108" />
              <rect
                x="57"
                y="108"
                width="66"
                height="20"
                rx="5"
                className="fill-white"
              />
            </>
          )}
        </>
      )}
      {(architecture === 'wheeled' || architecture === 'wheeled-humanoid') && (
        <>
          <circle cx="55" cy="126" r="16" className="fill-slate-100" />
          <circle cx="125" cy="126" r="16" className="fill-slate-100" />
          <circle cx="55" cy="126" r="6" className="text-slate-400" />
          <circle cx="125" cy="126" r="6" className="text-slate-400" />
        </>
      )}
    </svg>
  );
}
