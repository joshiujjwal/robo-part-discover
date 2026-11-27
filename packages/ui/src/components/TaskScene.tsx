import { useId } from 'react';
import { t } from '../lib/i18n';

const SCENES = {
  plants: 'Plant-watering robot concept',
  interaction: 'Talking and waving robot concept',
  learning: 'Line-following robot concept',
  perception: 'Indoor sensing robot concept',
} as const;

/** The task shown by a conceptual robot illustration. */
export type RobotTask = keyof typeof SCENES;

/** Illustrations depict task intent, not validated hardware or engineering plans. */
export interface TaskSceneProps {
  task: RobotTask;
}

/** Show the robot in the context of its job instead of using a generic icon. */
export function TaskScene({ task }: TaskSceneProps) {
  const id = useId();
  const isPlant = task === 'plants';
  const isInteraction = task === 'interaction';
  return (
    <svg
      viewBox="0 0 300 170"
      role="img"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-desc`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-full w-full text-slate-600"
    >
      <title id={`${id}-title`}>{t(SCENES[task])}</title>
      <desc id={`${id}-desc`}>
        {t(
          'Illustrated task concept. Not a validated build, wiring diagram or parts specification.',
        )}
      </desc>
      <path d="M24 145H276" className="text-slate-300" />
      {isPlant && (
        <>
          <path d="M211 119L218 143H247L254 119Z" className="fill-white" />
          <path
            d="M232 118V70M232 97L215 83M232 86L249 72"
            className="text-teal-700"
          />
          <path
            d="M232 79C209 80 210 59 212 54C229 54 236 64 232 79ZM232 95C246 96 262 87 260 73C243 71 233 80 232 95ZM229 102C210 105 200 92 202 83C219 81 229 87 229 102Z"
            className="fill-teal-100 text-teal-700"
          />
          <path
            d="M137 98H172Q180 98 180 106V112H204"
            className="text-teal-700"
          />
          <path
            d="M209 115L209 118M218 116L219 120M226 116L228 120"
            className="text-sky-700"
          />
          <rect
            x="84"
            y="77"
            width="46"
            height="36"
            rx="7"
            className="fill-sky-100 text-sky-700"
          />
          <path d="M89 98H125M106 77V70H117" className="text-sky-700" />
        </>
      )}
      {task === 'learning' && (
        <>
          <path
            d="M38 145C38 130 72 132 80 118C89 100 46 85 62 64C79 42 129 52 143 36"
            strokeWidth="7"
            className="text-slate-300"
          />
          <path
            d="M211 55L224 78L237 55M224 78V112"
            className="text-teal-700"
          />
          <path
            d="M198 67H250"
            strokeDasharray="3 5"
            className="text-slate-300"
          />
          <path d="M200 124H245M202 132H235" className="text-slate-300" />
          <path d="M117 129L98 137M129 137L114 145" className="text-teal-700" />
        </>
      )}
      {task === 'perception' && (
        <>
          <path
            d="M210 50H258V143H210Z"
            className="fill-white text-slate-300"
          />
          <path
            d="M216 78H252M216 107H252M233 55V139"
            className="text-slate-300"
          />
          <path
            d="M153 70L206 47M156 83H199M153 96L201 117"
            strokeDasharray="3 5"
            className="text-sky-700"
          />
          <circle
            cx="202"
            cy="46"
            r="4"
            className="fill-sky-100 text-sky-700"
          />
          <circle
            cx="205"
            cy="120"
            r="4"
            className="fill-sky-100 text-sky-700"
          />
          <path d="M44 77V119H65V83" className="text-slate-300" />
        </>
      )}
      {isInteraction ? (
        <>
          <rect
            x="98"
            y="36"
            width="43"
            height="34"
            rx="12"
            className="fill-white"
          />
          <circle
            cx="111"
            cy="51"
            r="3"
            className="fill-teal-700 text-teal-700"
          />
          <circle
            cx="128"
            cy="51"
            r="3"
            className="fill-teal-700 text-teal-700"
          />
          <path d="M112 60Q120 65 128 60M120 70V79" />
          <rect
            x="94"
            y="79"
            width="51"
            height="41"
            rx="10"
            className="fill-white"
          />
          <rect
            x="109"
            y="90"
            width="21"
            height="12"
            rx="3"
            className="fill-teal-100 text-teal-700"
          />
          <path d="M95 87L73 105L65 122M145 88L163 72L162 51" strokeWidth="3" />
          <circle cx="163" cy="72" r="5" className="fill-white" />
          <path d="M157 52L151 45M162 48V38M167 51L174 43M120 120V141H86M120 141H155" />
          <path
            d="M188 31H240Q251 31 251 42V66Q251 77 240 77H211L197 87V77H188Q178 77 178 66V42Q178 31 188 31Z"
            className="fill-white text-slate-300"
          />
          <path d="M193 50H235M193 59H221" className="text-teal-700" />
        </>
      ) : (
        <>
          {!isPlant && (
            <>
              <path d="M119 108V77" />
              <rect
                x="97"
                y="52"
                width="45"
                height="27"
                rx="9"
                className="fill-white"
              />
              <circle
                cx="109"
                cy="65"
                r="4"
                className="fill-teal-100 text-teal-700"
              />
              <circle
                cx="130"
                cy="65"
                r="4"
                className="fill-teal-100 text-teal-700"
              />
            </>
          )}
          <rect
            x="65"
            y="108"
            width="106"
            height="25"
            rx="9"
            className="fill-white"
          />
          <path d="M92 118H142" className="text-slate-300" />
          <circle cx="81" cy="132" r="13" className="fill-slate-100" />
          <circle cx="155" cy="132" r="13" className="fill-slate-100" />
          <circle cx="81" cy="132" r="4" className="text-slate-400" />
          <circle cx="155" cy="132" r="4" className="text-slate-400" />
        </>
      )}
    </svg>
  );
}
