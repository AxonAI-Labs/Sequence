import Image from "next/image";
import logo from "@/app/icon.png";

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5 text-sm tracking-tight">
      <Image src={logo} alt="" width={32} height={32} loading="eager" className="shrink-0" />
      <span>
        <span className="text-muted-foreground">NeuroBook</span>{" "}
        <span className="font-semibold">Sequence</span>
      </span>
    </span>
  );
}
