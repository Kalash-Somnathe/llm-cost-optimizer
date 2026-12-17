"use client";

import { useSyncExternalStore } from "react";
import {
  getServerSnapshot,
  getWorkloadSnapshot,
  subscribeWorkload,
} from "@/lib/workload/storage";
import Report from "./Report";

export default function ReportView() {
  const stored = useSyncExternalStore(subscribeWorkload, getWorkloadSnapshot, getServerSnapshot);
  return <Report lines={stored.lines} isExample={stored.isExample} />;
}
