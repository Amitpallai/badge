"use client";
import { NeutralToneMapping } from "three";
import { Canvas } from "@react-three/fiber";
import { useGLTF, Environment, Lightformer } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import Band from "@/components/band";
import type { BackProfile } from "@/components/badge-back";
import { useVotes } from "@/components/use-votes";

const SITE = "https://amitpallai.vercel.app";

// Profile card on the back of the badge.
const PROFILE: BackProfile = {
  tagline: ["BUILDING BOLD", "WEB EXPERIENCES."],
  name: "Amit Kumar Pallai",
  handle: "@amitpallai",
  bio: ["Full-Stack Developer.", "NextJS, MERN Stack"],
  stat: { value: "5", label: "Projects" },
  link: { label: "amitpallai.vercel.app", href: SITE },
  github: "https://github.com/Amitpallai",
};

useGLTF.preload("/assets/3d/card.glb");

if (typeof window !== "undefined") {
  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    const msg = args[0];
    if (typeof msg === "string") {
      if (
        msg.includes("THREE.Clock") ||
        msg.includes("deprecated parameters") ||
        msg.includes("THREE.WebGLProgram")
      ) {
        return;
      }
    }
    originalWarn(...args);
  };
}

export default function Register() {
  const votes = useVotes();
  return (
    <div className="relative h-screen w-full oklch(20.5% 0 none)">
      <div className="flex h-screen w-full bg-[#080B0E] ">
        <Canvas
          camera={{ position: [0, 0, 13], fov: 25 }}
          // keeps texture colors true; the default ACES washed out the card photo
          gl={{ toneMapping: NeutralToneMapping }}
          // touch-action: none, or mobile browsers take a finger drag as a scroll/pull-to-refresh
          // and cancel the pointer, so the card can't be dragged by touch
          style={{ backgroundColor: "transparent", touchAction: "none" }}
        >
          <ambientLight intensity={Math.PI} />
          <Physics
            debug={false}
            interpolate
            gravity={[0, -40, 0]}
            timeStep={1 / 60}
          >
            <Band
              votes={votes}
              name="Amit Pallai"
              role="Software Developer"
              title="Software Developer"
              profile={PROFILE}
              avatar="/assets/images/amit-avatar.jpg"
              photo="/assets/images/daffa.png"
              logo="/assets/images/company-logo.png"
              cardBackground="/assets/images/card-texture.avif"
              lanyardFabric="/assets/images/lanyard-texture.jpg"
            />
          </Physics>
          <Environment blur={0.75}>
            <Lightformer
              intensity={2}
              color="white"
              position={[0, -1, 5]}
              rotation={[0, 0, Math.PI / 3]}
              scale={[100, 0.1, 1]}
            />
            <Lightformer
              intensity={3}
              color="white"
              position={[-1, -1, 1]}
              rotation={[0, 0, Math.PI / 3]}
              scale={[100, 0.1, 1]}
            />
            <Lightformer
              intensity={3}
              color="white"
              position={[1, 1, 1]}
              rotation={[0, 0, Math.PI / 3]}
              scale={[100, 0.1, 1]}
            />
            <Lightformer
              intensity={10}
              color="white"
              position={[-10, 0, 14]}
              rotation={[0, Math.PI / 2, Math.PI / 3]}
              scale={[100, 10, 1]}
            />
          </Environment>
        </Canvas>
      </div>

      {/* Same vote as the button on the back of the card, for anyone who'd rather just click. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center gap-2 px-4 text-center">
        <button
          type="button"
          onClick={votes.vote}
          disabled={votes.voted || votes.sending}
          aria-live="polite"
          className={`pointer-events-auto inline-flex items-center gap-3 rounded-full py-2 pr-2 pl-5 text-sm font-semibold text-white shadow-lg transition active:scale-95 disabled:cursor-default ${
            votes.voted ? "bg-[#1d9bf0]" : "bg-black hover:bg-neutral-800"
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
            {votes.voted ? (
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" fill="#ff5d73" />
            )}
          </svg>
          {votes.voted ? "Thanks for voting!" : "Vote for Amit"}
          <span className="min-w-9 rounded-full bg-white/15 px-2.5 py-1 text-center text-xs tabular-nums">
            {votes.count === null ? "…" : votes.count.toLocaleString("en-US")}
          </span>
        </button>
        {votes.error ? (
          <p className="text-xs text-red-600">Couldn&apos;t reach the vote counter. Try again in a moment.</p>
        ) : (
          <p className="text-xs text-neutral-500">
            Tap the badge to flip it · drag to swing it ·{" "}
            <a
              href={SITE}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto font-medium text-neutral-700 underline underline-offset-2 hover:text-black"
            >
              amitpallai.vercel.app
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
