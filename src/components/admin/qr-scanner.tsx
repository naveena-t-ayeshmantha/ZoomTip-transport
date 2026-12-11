"use client";

import { Scanner, type IScannerError } from "@yudiel/react-qr-scanner";

/** Plain-language camera problems, so the conductor knows what to do next. */
export function cameraMessage(error: IScannerError): string {
  switch (error.kind) {
    case "permission-denied":
      return "Camera access was blocked. Allow the camera for this site in your browser settings, or type the OTP instead.";
    case "insecure-context":
      return "The camera only works on a secure (https) connection. Open the https address of this site, or type the OTP instead.";
    case "no-camera":
      return "No camera was found on this device. Type the OTP instead.";
    case "in-use":
      return "The camera is being used by another app. Close it and try again.";
    default:
      return "The camera could not be started. Type the OTP instead.";
  }
}

/**
 * Rear camera if there is one. Sizes are "ideal" only: the library's own default
 * demands at least 640 px of height, which rejects 480p laptop webcams.
 * A module-level constant, so the scanner sees the same object on every render.
 */
const CAMERA: MediaTrackConstraints = {
  facingMode: "environment",
  width: { ideal: 1280 },
  height: { ideal: 720 },
};

type Props = {
  onDetect: (value: string) => void;
  onError: (message: string) => void;
  /** Freeze the camera while a result is on screen. */
  paused: boolean;
};

/** Camera QR reader. Loaded with `next/dynamic` (ssr: false) from VerifyTicket. */
export default function QrScanner({ onDetect, onError, paused }: Props) {
  return (
    <div className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl border bg-black">
      <Scanner
        paused={paused}
        formats={["qr_code"]}
        constraints={CAMERA}
        components={{ finder: true, torch: true }}
        onScan={(codes) => {
          const value = codes[0]?.rawValue?.trim();
          if (value) onDetect(value);
        }}
        onError={(e) => {
          // kept in the console so a failing phone can be diagnosed from the browser's dev tools
          console.warn("[qr-scanner]", e.kind, e.message, e.cause);
          onError(cameraMessage(e));
        }}
      />
    </div>
  );
}
