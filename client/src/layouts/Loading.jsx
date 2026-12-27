import { AudioLines } from "lucide-react";
export default function Loading() {
  return (
    <div className="loadingMusic" role="status">
      <AudioLines />
      Loading music…
    </div>
  );
}
