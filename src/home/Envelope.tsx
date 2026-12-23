import type { Ref } from "react";
import { SAMPLE_PHOTO } from "@/engine/sample";
import type { SignatureConfig } from "@/engine/types";
import { nearby, pictureFrom } from "@/parts/pictures";

/** The envelope the letter lies on. It is a drawing: everything it says is said elsewhere as well. */
export function Envelope({ ref, config }: { ref: Ref<HTMLDivElement>; config: SignatureConfig }) {
  const face = pictureFrom(config.local)("photo", config.details.photoUrl) || nearby(SAMPLE_PHOTO);
  return (
    <div ref={ref} className="cover" aria-hidden="true">
      <div className="envelope">
        <div className="envelope-paper">
          <p className="by-air">
            <span>Par avion</span>
            <span>By airmail</span>
          </p>
          <div className="postage">
            {/* eslint-disable-next-line @next/next/no-img-element -- the person's own picture, from wherever it is */}
            <img src={face} alt="" width={92} height={92} />
            <p>One reply</p>
          </div>
          <svg className="postmark" viewBox="0 0 230 120" width="230" height="120" fill="none" stroke="currentColor" strokeWidth="2.4">
            <g>
              <circle cx="60" cy="60" r="50" />
              <circle cx="60" cy="60" r="33" />
              <path id="postmark-over" d="M19 60 a41 41 0 0 1 82 0" stroke="none" />
              <path id="postmark-under" d="M12 60 a48 48 0 0 0 96 0" stroke="none" />
              <text>
                <textPath href="#postmark-over" startOffset="50%" textAnchor="middle">
                  SignatureStudio
                </textPath>
              </text>
              <text>
                <textPath href="#postmark-under" startOffset="50%" textAnchor="middle">
                  Loadout
                </textPath>
              </text>
              <path d="M44 62 L56 71 L78 48" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {[34, 48, 62, 76, 90].map((y) => (
              <path key={y} d={`M114 ${y} c10 -9 18 -9 28 0 s18 9 28 0 s18 -9 28 0 s18 9 28 0`} />
            ))}
          </svg>
          <div className="address-lines">
            <p>To everyone you write to</p>
            <p>Any inbox, any screen</p>
            <p>The whole world</p>
          </div>
        </div>
      </div>
    </div>
  );
}
