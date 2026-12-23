import StageFrame from "@/components/StageFrame";
import { ONDHOKARER_IRON_MAN } from "@/lib/projects";

export const dynamic = "force-dynamic";

export default function FramePage({ searchParams }: { searchParams: { t?: string } }) {
  const t = parseFloat(searchParams.t ?? "0") || 0;
  return (
    <div style={{ margin: 0, width: 1080, height: 1920, background: "#000" }}>
      <StageFrame project={ONDHOKARER_IRON_MAN} t={t} />
    </div>
  );
}
