import { GraduationCap } from "lucide-react";

export default function Logo({
  logo,
  size = 40,
}: {
  logo?: string | null;
  size?: number;
}) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={logo}
        alt="Логотип"
        width={size}
        height={size}
        className="rounded-xl object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="flex items-center justify-center rounded-xl bg-brand-700 text-gold-400"
      style={{ width: size, height: size }}
    >
      <GraduationCap size={size * 0.6} />
    </div>
  );
}
